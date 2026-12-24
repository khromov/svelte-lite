<script lang="ts">
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import ListErrors from '#lib/components/ListErrors.svelte';
	import type { Article, Errors } from '#lib/types.ts';

	type Fields = Pick<Article, 'title' | 'description' | 'body' | 'tagList'>;

	interface Props {
		article?: Fields;
		/** What was sent and refused */
		values?: Fields;
		errors?: Errors;
	}

	let {
		article = { title: '', description: '', body: '', tagList: [] },
		values = article,
		errors
	}: Props = $props();

	let tagList = $derived(values.tagList);
	let newTag = $state('');
	let publishing = $state(false);

	function addTag() {
		const tag = newTag.trim();
		if (tag && !tagList.includes(tag)) tagList = [...tagList, tag];
		newTag = '';
	}
</script>

<div class="editor-page">
	<div class="container page">
		<div class="row">
			<div class="col-md-10 offset-md-1 col-xs-12">
				<ListErrors {errors} />

				<form
					method="POST"
					{@attach enhance(() => {
						publishing = true;
						return async ({ update }) => {
							await update();
							publishing = false;
						};
					})}
				>
					<fieldset disabled={publishing}>
						<fieldset class="form-group">
							<input
								class="form-control form-control-lg"
								name="title"
								type="text"
								placeholder="Article Title"
								aria-label="Article Title"
								value={values.title}
							/>
						</fieldset>
						<fieldset class="form-group">
							<input
								class="form-control"
								name="description"
								type="text"
								placeholder="What's this article about?"
								aria-label="What's this article about?"
								value={values.description}
							/>
						</fieldset>
						<fieldset class="form-group">
							<textarea
								class="form-control"
								name="body"
								rows="8"
								placeholder="Write your article (in markdown)"
								aria-label="Write your article (in markdown)"
								value={values.body}
							></textarea>
						</fieldset>
						<fieldset class="form-group">
							<input
								class="form-control"
								type="text"
								placeholder="Enter tags"
								aria-label="Enter tags"
								bind:value={newTag}
								onkeydown={(event) => {
									if (event.key !== 'Enter' || event.isComposing) return;
									// not the form
									event.preventDefault();
									addTag();
								}}
							/>
							<div class="tag-list">
								{#each tagList as tag (tag)}
									<button
										type="button"
										class="tag-default tag-pill"
										aria-label="Remove {tag}"
										onclick={() => (tagList = tagList.filter((other) => other !== tag))}
										transition:scale={{ duration: 200 }}
										animate:flip={{ duration: 200 }}
									>
										<i class="ion-close-round" aria-hidden="true"></i>
										{tag}
									</button>
								{/each}
							</div>
						</fieldset>

						{#each tagList as tag (tag)}
							<input type="hidden" name="tag" value={tag} />
						{/each}

						<button class="btn btn-lg pull-xs-right btn-primary">Publish Article</button>
					</fieldset>
				</form>
			</div>
		</div>
	</div>
</div>

<style>
	.tag-list {
		margin-top: 0.5rem;
	}
</style>
