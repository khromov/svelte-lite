export const faq = [
	{
		question: 'What happens to my events if Wayside is down?',
		answer:
			'The endpoint that receives events runs in three regions and does nothing but write to a replicated log, so it stays up when the rest does not. If it cannot take an event, our SDKs keep it in memory and try again for up to ten minutes. Deliveries that were due during an outage go out when it ends, oldest first.'
	},
	{
		question: 'What counts as an event?',
		answer:
			'One call to the send API, however many endpoints it goes to and however many attempts it takes. Retries, replays and test events are free, because we would rather you used them.'
	},
	{
		question: 'Can my customers see their own deliveries?',
		answer:
			'Yes. The customer portal shows them the endpoints they registered, every attempt with its response, and a button to replay. It runs under a subdomain of yours, and you open it from your own app with a link that you sign.'
	},
	{
		question: 'Do I have to change how my customers verify signatures?',
		answer:
			'Not if you already sign with HMAC. Bring your secrets and the name of your header, and Wayside signs the way you do now. New endpoints get the Standard Webhooks format unless you say otherwise.'
	},
	{
		question: 'How do I leave?',
		answer:
			'Export your endpoints and secrets with one command, and send the events yourself. There is no format of ours in what your customers receive, so they will not notice.'
	}
];
