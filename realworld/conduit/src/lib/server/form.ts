/** Text fields of a submitted form. A field that is missing is an empty string */
export function fields<Name extends string>(data: FormData, ...names: Name[]) {
	return Object.fromEntries(
		names.map((name) => {
			const value = data.get(name);
			return [name, typeof value === 'string' ? value : ''];
		})
	) as Record<Name, string>;
}

/** The page that a form was on, for an action that can be used from several */
export function pageOfForm(request: Request, fallback: string) {
	const referer = request.headers.get('referer');
	if (!referer) return fallback;
	const { pathname, search } = new URL(referer);
	return pathname + search;
}
