<script lang="ts">
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const tag = $derived(page.params.tag);
	const following = $derived(page.url.searchParams.get('feed') === 'following');
</script>

<div class="home-page">
	{#if !data.user}
		<div class="banner">
			<div class="container">
				<h1 class="logo-font">conduit</h1>
				<p>A place to share your knowledge.</p>
			</div>
		</div>
	{/if}

	<div class="container page">
		<div class="row">
			<div class="col-md-9 col-xs-12">
				<div class="feed-toggle">
					<ul class="nav nav-pills outline-active">
						{#if data.user}
							<li class="nav-item">
								<a class={['nav-link', { active: following }]} href="/?feed=following">Your Feed</a>
							</li>
						{/if}
						<li class="nav-item">
							<a class={['nav-link', { active: !following && !tag }]} href="/">Global Feed</a>
						</li>
						{#if tag}
							<li class="nav-item">
								<a class="nav-link active" href="/tag/{encodeURIComponent(tag)}">
									<i class="ion-pound" aria-hidden="true"></i>
									{tag}
								</a>
							</li>
						{/if}
					</ul>
				</div>

				{@render children()}
			</div>

			<div class="col-md-3 col-xs-12">
				<div class="sidebar">
					<p>Popular Tags</p>
					<div class="tag-list">
						{#each data.tags as tag (tag)}
							<a href="/tag/{encodeURIComponent(tag)}" class="tag-pill tag-default">{tag}</a>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
</div>
