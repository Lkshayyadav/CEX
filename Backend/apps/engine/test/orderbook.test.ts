import test from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from 'decimal.js';
import { OrderBook } from '../src/orderbook';
import type { Order, OrderSide, OrderType } from '@cex/types';

const MARKET_ID = 'market-btc-inr';

let clock = Date.UTC(2026, 0, 1, 0, 0, 0);
let counter = 0;

function nextTime(): Date {
  // Monotonic timestamps so price-time priority is unambiguous in tests.
  clock += 1000;
  return new Date(clock);
}

interface OrderOverrides {
  id?: string;
  userId?: string;
  side: OrderSide;
  type?: OrderType;
  price?: string | null;
  quantity: string;
  filledQuantity?: string;
  remainingQuantity?: string;
  averageFillPrice?: string | null;
  createdAt?: Date;
}

function makeOrder(over: OrderOverrides): Order {
  counter += 1;
  const createdAt = over.createdAt ?? nextTime();
  return {
    id: over.id ?? `order-${counter}`,
    userId: over.userId ?? `user-${counter}`,
    marketId: MARKET_ID,
    side: over.side,
    type: over.type ?? 'LIMIT',
    status: 'OPEN',
    price: over.price ?? null,
    quantity: over.quantity,
    filledQuantity: over.filledQuantity ?? '0',
    remainingQuantity: over.remainingQuantity ?? over.quantity,
    averageFillPrice: over.averageFillPrice ?? null,
    createdAt,
    updatedAt: createdAt,
  };
}

function dec(value: string | null | undefined): Decimal {
  return new Decimal(value ?? '0');
}

function bestBid(book: OrderBook): string | null {
  const bids = book.getBids();
  return bids.length > 0 ? bids[0].price : null;
}

function bestAsk(book: OrderBook): string | null {
  const asks = book.getAsks();
  return asks.length > 0 ? asks[0].price : null;
}

function assertUncrossed(book: OrderBook, label: string): void {
  const bid = bestBid(book);
  const ask = bestAsk(book);
  if (bid !== null && ask !== null) {
    assert.ok(
      dec(bid).lt(dec(ask)),
      `${label}: book crossed, best bid ${bid} >= best ask ${ask}`,
    );
  }

  const depth = book.getDepth();
  for (let i = 1; i < depth.bids.length; i += 1) {
    assert.ok(dec(depth.bids[i - 1][0]).gt(dec(depth.bids[i][0])), `${label}: bid depth not descending`);
  }
  for (let i = 1; i < depth.asks.length; i += 1) {
    assert.ok(dec(depth.asks[i - 1][0]).lt(dec(depth.asks[i][0])), `${label}: ask depth not ascending`);
  }
  if (depth.bids.length > 0 && depth.asks.length > 0) {
    assert.ok(
      dec(depth.bids[0][0]).lt(dec(depth.asks[0][0])),
      `${label}: aggregated depth crossed`,
    );
  }
}

test('rests an order that does not cross and leaves the book uncrossed', () => {
  const book = new OrderBook('BTC/INR');
  const sell = makeOrder({ side: 'SELL', price: '100', quantity: '5' });
  book.addOrder(sell);

  const buy = makeOrder({ side: 'BUY', price: '99', quantity: '5' });
  const result = book.addOrder(buy);

  assert.equal(result.fills.length, 0);
  assert.equal(buy.status, 'OPEN');
  assert.equal(buy.remainingQuantity, '5');
  assert.equal(bestBid(book), '99');
  assert.equal(bestAsk(book), '100');
  assertUncrossed(book, 'non-crossing limit');
});

test('matches in FIFO order at the same price', () => {
  const book = new OrderBook('BTC/INR');
  const first = makeOrder({ side: 'SELL', price: '100', quantity: '5', userId: 'maker-1' });
  const second = makeOrder({ side: 'SELL', price: '100', quantity: '5', userId: 'maker-2' });
  book.addOrder(first);
  book.addOrder(second);

  const buy = makeOrder({ side: 'BUY', price: '100', quantity: '8', userId: 'taker' });
  const result = book.addOrder(buy);

  assert.equal(result.fills.length, 2);
  assert.equal(result.fills[0].makerOrderId, first.id, 'oldest order at the price fills first');
  assert.equal(result.fills[0].quantity, '5');
  assert.equal(result.fills[1].makerOrderId, second.id);
  assert.equal(result.fills[1].quantity, '3');

  assert.equal(first.status, 'FILLED');
  assert.equal(second.status, 'PARTIALLY_FILLED');
  assert.equal(second.remainingQuantity, '2');
  assert.equal(buy.status, 'FILLED');
  assert.equal(buy.remainingQuantity, '0');
  assert.equal(book.getAsks().length, 1);
  assertUncrossed(book, 'FIFO');
});

test('partially fills a resting maker without removing it', () => {
  const book = new OrderBook('BTC/INR');
  const maker = makeOrder({ side: 'SELL', price: '100', quantity: '10' });
  book.addOrder(maker);

  const taker = makeOrder({ side: 'BUY', price: '100', quantity: '4' });
  const result = book.addOrder(taker);

  assert.equal(result.fills.length, 1);
  assert.equal(result.fills[0].quantity, '4');
  assert.equal(maker.filledQuantity, '4');
  assert.equal(maker.remainingQuantity, '6');
  assert.equal(maker.status, 'PARTIALLY_FILLED');
  assert.equal(taker.status, 'FILLED');
  assert.equal(book.getAsks().length, 1);
  assert.equal(book.getAsks()[0].remainingQuantity, '6');
  assert.equal(result.makerUpdates.length, 1);
  assert.equal(result.makerUpdates[0].status, 'PARTIALLY_FILLED');
  assertUncrossed(book, 'partial maker');
});

test('sweeps several price levels and averages the fill price', () => {
  const book = new OrderBook('BTC/INR');
  book.addOrder(makeOrder({ side: 'SELL', price: '100', quantity: '4' }));
  book.addOrder(makeOrder({ side: 'SELL', price: '101', quantity: '4' }));
  const top = makeOrder({ side: 'SELL', price: '102', quantity: '5' });
  book.addOrder(top);

  const buy = makeOrder({ side: 'BUY', price: '102', quantity: '10' });
  const result = book.addOrder(buy);

  assert.deepEqual(
    result.fills.map((fill) => [fill.price, fill.quantity]),
    [
      ['100', '4'],
      ['101', '4'],
      ['102', '2'],
    ],
  );
  assert.equal(buy.status, 'FILLED');
  assert.equal(buy.filledQuantity, '10');
  assert.equal(dec(buy.averageFillPrice).toString(), new Decimal('1008').div(10).toString());
  assert.equal(top.remainingQuantity, '3');
  assert.equal(top.status, 'PARTIALLY_FILLED');
  assert.equal(book.getAsks().length, 1);
  assert.equal(bestAsk(book), '102');
  assert.equal(book.getBids().length, 0);
  assertUncrossed(book, 'sweep');
});

test('respects price priority over arrival time on the bid side', () => {
  const book = new OrderBook('BTC/INR');
  book.addOrder(makeOrder({ side: 'BUY', price: '100', quantity: '5' }));
  const better = makeOrder({ side: 'BUY', price: '101', quantity: '5' });
  book.addOrder(better);

  assert.equal(bestBid(book), '101');

  const sell = makeOrder({ side: 'SELL', quantity: '5', type: 'MARKET' });
  const result = book.addOrder(sell);

  assert.equal(result.fills.length, 1);
  assert.equal(result.fills[0].price, '101');
  assert.equal(result.fills[0].makerOrderId, better.id);
  assert.equal(sell.status, 'FILLED');
  assertUncrossed(book, 'price priority');
});

test('keeps time priority when a partially filled order rests again', () => {
  const book = new OrderBook('BTC/INR');
  const older = makeOrder({ side: 'BUY', price: '100', quantity: '10' });
  book.addOrder(older);

  // Take 4 of the resting bid so it re-enters the book as PARTIALLY_FILLED.
  book.addOrder(makeOrder({ side: 'SELL', price: '100', quantity: '4' }));
  assert.equal(older.remainingQuantity, '6');

  // A later order at the same price must queue behind the older remainder.
  const newer = makeOrder({ side: 'BUY', price: '100', quantity: '6' });
  book.addOrder(newer);

  const result = book.addOrder(makeOrder({ side: 'SELL', price: '100', quantity: '6' }));
  assert.equal(result.fills.length, 1);
  assert.equal(result.fills[0].makerOrderId, older.id, 'older remainder keeps priority');
  assert.equal(older.status, 'FILLED');
  assert.equal(newer.remainingQuantity, '6');
});

test('rejects a market order with no liquidity and drops an unfilled remainder', () => {
  const empty = new OrderBook('BTC/INR');
  const rejected = makeOrder({ side: 'BUY', type: 'MARKET', quantity: '5' });
  const rejectedResult = empty.addOrder(rejected);

  assert.equal(rejectedResult.fills.length, 0);
  assert.equal(rejected.status, 'REJECTED');
  assert.equal(empty.getBids().length, 0);

  const book = new OrderBook('BTC/INR');
  book.addOrder(makeOrder({ side: 'SELL', price: '100', quantity: '4' }));
  book.addOrder(makeOrder({ side: 'SELL', price: '101', quantity: '4' }));

  const market = makeOrder({ side: 'BUY', type: 'MARKET', quantity: '10' });
  const result = book.addOrder(market);

  assert.equal(result.fills.length, 2);
  assert.equal(market.filledQuantity, '8');
  assert.equal(market.remainingQuantity, '2');
  assert.equal(market.status, 'PARTIALLY_FILLED');
  assert.equal(book.getBids().length, 0, 'a market remainder never rests in the book');
  assert.equal(book.getAsks().length, 0);
});

test('matches the sell side against the best bids', () => {
  const book = new OrderBook('BTC/INR');
  book.addOrder(makeOrder({ side: 'BUY', price: '100', quantity: '5' }));
  const lowerBid = makeOrder({ side: 'BUY', price: '99', quantity: '5' });
  book.addOrder(lowerBid);

  const sell = makeOrder({ side: 'SELL', price: '99', quantity: '7' });
  const result = book.addOrder(sell);

  assert.deepEqual(
    result.fills.map((fill) => [fill.price, fill.quantity]),
    [
      ['100', '5'],
      ['99', '2'],
    ],
  );
  assert.equal(sell.status, 'FILLED');
  assert.equal(dec(sell.averageFillPrice).toString(), new Decimal('698').div(7).toString());
  assert.equal(lowerBid.remainingQuantity, '3');
  assert.equal(book.getBids().length, 1);
  assertUncrossed(book, 'sell sweep');
});

test('cancels a resting order and returns null for an unknown id', () => {
  const book = new OrderBook('BTC/INR');
  const resting = makeOrder({ side: 'SELL', price: '100', quantity: '5' });
  book.addOrder(resting);

  const cancelled = book.cancelOrder(resting.id);
  assert.ok(cancelled);
  assert.equal(cancelled!.status, 'CANCELLED');
  assert.equal(book.getAsks().length, 0);
  assert.equal(book.cancelOrder(resting.id), null);
  assert.equal(book.cancelOrder('does-not-exist'), null);
});

test('aggregates depth by price', () => {
  const book = new OrderBook('BTC/INR');
  book.addOrder(makeOrder({ side: 'SELL', price: '101', quantity: '2' }));
  book.addOrder(makeOrder({ side: 'SELL', price: '101', quantity: '3' }));
  book.addOrder(makeOrder({ side: 'SELL', price: '102', quantity: '1' }));
  book.addOrder(makeOrder({ side: 'BUY', price: '99', quantity: '4' }));

  const depth = book.getDepth();
  assert.deepEqual(depth.asks, [
    ['101', '5'],
    ['102', '1'],
  ]);
  assert.deepEqual(depth.bids, [['99', '4']]);
});

test('ignores an order with nothing left to fill', () => {
  const book = new OrderBook('BTC/INR');
  const empty = makeOrder({ side: 'BUY', price: '100', quantity: '0', remainingQuantity: '0' });
  const result = book.addOrder(empty);

  assert.equal(result.fills.length, 0);
  assert.equal(book.getBids().length, 0);
});

test('keeps every invariant across a long random sequence of orders', () => {
  const book = new OrderBook('BTC/INR');
  const prices = ['98', '99', '100', '101', '102'];
  const quantities = ['1', '2', '3', '4', '5'];

  // Deterministic PRNG so a failure is reproducible.
  let seed = 42;
  const random = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)];

  for (let i = 0; i < 400; i += 1) {
    const side: OrderSide = random() < 0.5 ? 'BUY' : 'SELL';
    const type: OrderType = random() < 0.15 ? 'MARKET' : 'LIMIT';
    const quantity = pick(quantities);
    const order = makeOrder({
      side,
      type,
      price: type === 'LIMIT' ? pick(prices) : null,
      quantity,
    });
    const quantityBefore = dec(order.remainingQuantity);

    const result = book.addOrder(order);
    const filled = result.fills.reduce((sum, fill) => sum.plus(fill.quantity), new Decimal(0));

    // Fill accounting: what the taker reports filled equals the sum of its fills.
    assert.equal(dec(order.filledQuantity).toString(), filled.toString(), 'filled quantity must equal the sum of fills');
    assert.equal(
      dec(order.remainingQuantity).plus(dec(order.filledQuantity)).toString(),
      quantityBefore.toString(),
      'remaining plus filled must equal the submitted quantity',
    );

    for (const fill of result.fills) {
      assert.ok(dec(fill.quantity).gt(0), 'fill quantity must be positive');
      if (order.type === 'LIMIT') {
        if (side === 'BUY') {
          assert.ok(dec(fill.price).lte(dec(order.price)), 'buy fill cannot exceed the limit price');
        } else {
          assert.ok(dec(fill.price).gte(dec(order.price)), 'sell fill cannot go below the limit price');
        }
      }
    }

    for (const maker of result.makerUpdates) {
      assert.ok(dec(maker.remainingQuantity).gte(0), 'maker remaining quantity cannot go negative');
    }

    assertUncrossed(book, `random step ${i}`);
  }
});
