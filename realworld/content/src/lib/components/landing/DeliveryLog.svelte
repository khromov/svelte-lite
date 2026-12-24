<script lang="ts">
	import { reveal } from '#lib/reveal.ts';
</script>

<section>
	<div class="wrap">
		<div class="text reveal" {@attach reveal}>
			<h2>“Did you get it?” has an answer</h2>
			<p class="lede">
				Look up any event by customer, type or anything in its payload. You see what was sent, what
				came back and when the next attempt is due.
			</p>
			<dl>
				<div>
					<dt>Under a second</dt>
					<dd>to find one event among a month of them</dd>
				</div>
				<div>
					<dt>The full exchange</dt>
					<dd>with headers, body and timing of each attempt</dd>
				</div>
				<div>
					<dt>The same view for customers</dt>
					<dd>in a portal under your own domain</dd>
				</div>
			</dl>
		</div>
		<div class="shot reveal" {@attach reveal}>
			<enhanced:img
				src="../../assets/delivery-log.png"
				sizes="(min-width: 60rem) 56rem, 100vw"
				alt="The delivery log: a list of events with their endpoint, status and number of attempts, and the details of one that failed twice before it arrived"
				loading="lazy"
			/>
		</div>
	</div>
</section>

<style>
	section {
		overflow: hidden;
		margin-top: var(--section);
		padding-block: var(--section);
		background: var(--sunken);
	}

	.wrap {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 8fr);
		gap: 3rem clamp(2rem, 5vw, 5rem);
		align-items: center;
	}

	.lede {
		margin-top: 1.25rem;
	}

	dl {
		display: grid;
		gap: 1rem;
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--rule);
	}

	dt {
		font-weight: 700;
	}

	dd {
		color: var(--ink-soft);
	}

	/* the picture runs off the page on the right */
	.shot {
		width: 56rem;
	}

	.shot :global(img) {
		border: 1px solid var(--rule);
		border-radius: 10px;
	}

	@media (max-width: 60rem) {
		.wrap {
			grid-template-columns: minmax(0, 1fr);
		}

		.shot {
			width: 100%;
		}
	}
</style>
