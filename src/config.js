// The public project address and campaign identifiers are safe to ship.
const hosted = globalThis.location?.origin === 'https://xcai66073-del.github.io';
const testing = new URLSearchParams(globalThis.location?.search ?? '').get('mode') === 'test';
export const config = {
  endpoint: hosted ? 'https://yvzfylomqofdwktqdpcl.supabase.co/functions/v1/record' : '',
  campaign: hosted ? (testing ? 'course-test-v1' : 'course-live-v1') : 'demo-v1'
};
