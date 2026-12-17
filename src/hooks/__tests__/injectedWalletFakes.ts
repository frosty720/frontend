// Fake browser-extension wallets for tests: each answers EIP-1193 requests from a handler
// and can fire chainChanged like a real extension.
type Listener = (...args: unknown[]) => void;
type Handler = (method: string, params?: unknown) => unknown;

export class FakeExtensionWallet {
	readonly calls: string[] = [];
	private readonly listeners = new Map<string, Set<Listener>>();

	constructor(public chainIdHex: string, private readonly handler: Handler = () => null) {}

	request = async ({ method, params }: { method: string; params?: unknown }): Promise<unknown> => {
		this.calls.push(method);
		if (method === 'eth_chainId') return this.chainIdHex;
		return this.handler(method, params);
	};

	on = (event: string, listener: Listener) => {
		if (!this.listeners.has(event)) this.listeners.set(event, new Set());
		this.listeners.get(event)!.add(listener);
	};

	removeListener = (event: string, listener: Listener) => {
		this.listeners.get(event)?.delete(listener);
	};

	listenerCount(event: string): number {
		return this.listeners.get(event)?.size ?? 0;
	}

	switchTo(chainIdHex: string) {
		this.chainIdHex = chainIdHex;
		this.listeners.get('chainChanged')?.forEach((listener) => listener(chainIdHex));
	}
}
