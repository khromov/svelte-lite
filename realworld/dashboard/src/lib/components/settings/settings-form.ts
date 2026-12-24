import { toast } from 'svelte-sonner';

/** For `superForm`: keep what was entered, say so when it is saved, and warn before it is lost */
export const settingsFormOptions = {
	resetForm: false,
	taintedMessage: 'The changes are not saved. Leave the page anyway?',
	onUpdated({ form }: { form: { valid: boolean; message?: string } }) {
		if (form.valid && form.message) toast.success(form.message);
	},
	onError() {
		toast.error('The settings could not be saved');
	}
};
