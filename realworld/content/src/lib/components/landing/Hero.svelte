<script lang="ts">
	import { resolve } from '$app/paths';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import { fade } from 'svelte/transition';
	import Button from '../Button.svelte';

	type Tone = 'waiting' | 'trying' | 'failed' | 'delivered';
	interface Exit {
		arrow: number;
		name: string;
		url: string;
		tone: Tone;
		status: string;
	}

	// what the sign shows until somebody sends an event of their own
	let exits = $state<Exit[]>([
		{ arrow: 0, name: 'Billing', url: 'billing.acme.dev/hooks', tone: 'delivered', status: '200 in 84 ms' },
		{ arrow: 45, name: 'Warehouse', url: 'etl.acme.dev/events', tone: 'delivered', status: '200 on attempt 2' },
		{ arrow: 90, name: 'Partner', url: 'api.harbourline.example', tone: 'delivered', status: '202 in 131 ms' }
	]);

	/** When, which exit, and what happens there */
	const script: Array<[at: number, exit: number, tone: Tone, status: string]> = [
		[300, 0, 'trying', 'Sending'],
		[380, 1, 'trying', 'Sending'],
		[460, 2, 'trying', 'Sending'],
		[750, 0, 'delivered', '200 in 79 ms'],
		[950, 2, 'delivered', '202 in 118 ms'],
		[1150, 1, 'failed', '503, retry in 1 s'],
		[2150, 1, 'trying', 'Attempt 2'],
		[2600, 1, 'delivered', '200 on attempt 2']
	];

	let running = $state(false);
	let sent = $state(0);
	let timers: Array<ReturnType<typeof setTimeout>> = [];

	function send() {
		running = true;
		sent += 1;
		for (const exit of exits) {
			exit.tone = 'waiting';
			exit.status = 'Queued';
		}
		timers = script.map(([at, index, tone, status], step) =>
			setTimeout(() => {
				Object.assign(exits[index], { tone, status });
				if (step === script.length - 1) running = false;
			}, at)
		);
	}

	$effect(() => () => timers.forEach(clearTimeout));
</script>

<section class="wrap">
	<div class="exit-tab" aria-hidden="true">Exit <b>200</b></div>
	<div class="sign">
		<div class="message">
			<h1>Every webhook reaches its exit</h1>
			<p>
				Wayside takes the events your product sends, signs them, routes them and keeps trying until
				each one arrives. When a customer asks where theirs went, you can show them.
			</p>
			<div class="actions">
				<Button href={resolve('docs/quickstart')} variant="amber">Send your first event</Button>
				<Button href={resolve('pricing')} variant="quiet">See pricing</Button>
			</div>
		</div>

		<div class="board">
			<ul>
				{#each exits as exit (exit.name)}
					<li data-tone={exit.tone}>
						<svg viewBox="0 0 24 24" aria-hidden="true" style:rotate="{exit.arrow}deg">
							<path d="M12 21V4m-6.5 7L12 4l6.5 7" />
						</svg>
						<span class="name">
							{exit.name}
							<small>{exit.url}</small>
						</span>
						{#key exit.status}
							<span class="status" in:fade={{ duration: 150 }}>{exit.status}</span>
						{/key}
					</li>
				{/each}
			</ul>
			<div class="send">
				<code>invoice.paid</code>
				<button type="button" onclick={send} disabled={running}>
					<RotateCw size={16} />
					{running ? 'On its way' : 'Send a test event'}
				</button>
			</div>
			<p class="visually-hidden" role="status">
				{#if sent > 0 && !running}Test event {sent} delivered to {exits.length} endpoints{/if}
			</p>
		</div>
	</div>
</section>

<style>
	section {
		position: relative;
		padding-top: 4.25rem;
	}

	.exit-tab {
		position: absolute;
		top: 2rem;
		right: calc(var(--radius-sign) + 0.75rem);
		padding: 0.5rem 1rem 1.25rem;
		border: 3px solid var(--on-sign);
		border-radius: 10px 10px 0 0;
		background: var(--sign);
		box-shadow: 0 0 0 5px var(--sign);
		color: var(--on-sign);
		font-size: 1rem;
		font-weight: 700;
		line-height: 1;
		text-transform: uppercase;
	}

	.exit-tab b {
		font-size: 1.375rem;
		font-weight: 800;
	}

	.sign {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		border: 4px solid var(--on-sign);
		border-radius: var(--radius-sign);
		outline: 7px solid var(--sign);
		outline-offset: -1px;
		background: var(--sign);
		color: var(--on-sign);
	}

	.message {
		padding: clamp(1.75rem, 4.5vw, 4rem);
	}

	h1 {
		font-size: clamp(2.75rem, 6.6vw, 5.25rem);
		line-height: 0.96;
	}

	.message p {
		max-width: 31em;
		margin-top: 1.75rem;
		color: var(--on-sign-soft);
		font-size: clamp(1.0625rem, 1.6vw, 1.25rem);
		line-height: 1.5;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 2.25rem;
	}

	.board {
		display: flex;
		flex-direction: column;
		border-inline-start: 4px solid var(--on-sign);
	}

	ul {
		flex: 1;
		display: grid;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 2.75rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem clamp(1rem, 2.2vw, 1.75rem);
		border-bottom: 4px solid var(--on-sign);
	}

	li svg {
		width: 2.75rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 3.4;
	}

	.name {
		display: grid;
		font-size: 1.5rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	small {
		overflow: hidden;
		color: var(--on-sign-soft);
		font-size: 0.875rem;
		font-weight: 500;
		letter-spacing: 0;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.status {
		padding: 0.3125rem 0.5rem 0.1875rem;
		border-radius: 4px;
		background: var(--sign-deep);
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.3;
		text-align: end;
	}

	[data-tone='waiting'] .status {
		opacity: 0.7;
	}

	[data-tone='failed'] .status {
		background: var(--amber);
		color: var(--on-amber);
	}

	[data-tone='delivered'] .status {
		background: var(--on-sign);
		color: #00523b;
	}

	.send {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 1rem clamp(1rem, 2.2vw, 1.75rem);
	}

	.send button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0;
		border: 0;
		background: none;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.send button:disabled {
		cursor: progress;
		text-decoration: none;
	}

	@media (max-width: 60rem) {
		.sign {
			grid-template-columns: minmax(0, 1fr);
		}

		.board {
			border-inline-start: 0;
			border-top: 4px solid var(--on-sign);
		}
	}

	@media (max-width: 30rem) {
		li {
			grid-template-columns: 2.25rem minmax(0, 1fr);
		}

		li svg {
			width: 2.25rem;
		}

		.status {
			grid-column: 2;
			justify-self: start;
		}
	}
</style>
