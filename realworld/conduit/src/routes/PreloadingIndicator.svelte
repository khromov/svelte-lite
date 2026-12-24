<script lang="ts">
	let progress = $state(0);

	$effect(() => {
		let timeout: ReturnType<typeof setTimeout>;

		// ever slower, since nobody knows how long it will take
		function next() {
			progress += 0.1;
			const remaining = 1 - progress;
			if (remaining > 0.15) timeout = setTimeout(next, 500 / remaining);
		}

		timeout = setTimeout(next, 250);
		return () => clearTimeout(timeout);
	});
</script>

<div class="progress-container" role="progressbar" aria-label="Loading the page">
	<div class="progress" style:width="{progress * 100}%"></div>
</div>

{#if progress >= 0.4}
	<div class="fade"></div>
{/if}

<style>
	.progress-container {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 4px;
		z-index: 999;
	}

	.progress {
		position: absolute;
		left: 0;
		top: 0;
		height: 100%;
		background-color: var(--brand);
		transition: width 0.4s;
	}

	.fade {
		position: fixed;
		inset: 0;
		background-color: rgba(255, 255, 255, 0.3);
		pointer-events: none;
		z-index: 998;
		animation: fade 0.4s;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
</style>
