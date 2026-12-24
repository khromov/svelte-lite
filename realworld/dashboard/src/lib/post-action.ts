import { deserialize } from '$app/forms';
import { invalidateAll } from '$app/navigation';

/** Calls a form action of the current page without a form, and reloads the data if it succeeds */
export async function postAction(action: string, fields: Record<string, string | string[]>) {
	const body = new FormData();
	for (const [name, value] of Object.entries(fields)) {
		for (const item of [value].flat()) body.append(name, item);
	}

	const response = await fetch(action, { method: 'POST', body });
	const result = deserialize(await response.text());
	if (result.type === 'success') await invalidateAll();
	return result;
}
