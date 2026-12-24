import { randomUUID } from 'node:crypto';
import type { Order } from '../types.ts';

const orders = new Map<string, Order>();

export function placeOrder(order: Omit<Order, 'id' | 'number'>): Order {
	const placed = { ...order, id: randomUUID(), number: `T-${20418 + orders.size}` };
	orders.set(placed.id, placed);
	return placed;
}

export function findOrder(id: string) {
	return orders.get(id);
}
