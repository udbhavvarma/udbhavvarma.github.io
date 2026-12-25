/* Who an app can send personal data to, and what counts as personal data. Matched against code, never against comments. */
const pkg = (...names) => new RegExp(`(?:from\\s*|import\\s*\\(?\\s*|require\\(\\s*)['"](?:${names.join('|')})(?:/[^'"]*)?['"]`);
const py = (...names) => new RegExp(`^\\s*(?:from|import)\\s+(?:${names.join('|')})\\b`);

/* kind: tracker needs consent before it loads; ads also triggers California's opt-out; quiet analytics sets no identifiers by default. */
export const RECIPIENTS = [
  { id: 'ga', name: 'Google Analytics', kind: 'tracker', does: 'web analytics', match: [pkg('react-ga4?', '@next/third-parties/google', 'firebase/analytics'), /googletagmanager\.com|google-analytics\.com/], policy: /google analytics|google tag/i },
  { id: 'meta', name: 'Meta Pixel', kind: 'ads', does: 'ad targeting and measurement', match: [pkg('react-facebook-pixel'), /connect\.facebook\.net|\bfbq\(/], policy: /\bmeta\b|facebook/i },
  { id: 'gads', name: 'Google Ads', kind: 'ads', does: 'ad measurement', match: [/googleadservices\.com|['"]AW-\d{6,}/], policy: /google ads/i },
  { id: 'tiktok', name: 'TikTok Pixel', kind: 'ads', does: 'ad measurement', match: [/analytics\.tiktok\.com/], policy: /tiktok/i },
  { id: 'linkedin', name: 'LinkedIn Insight', kind: 'ads', does: 'ad measurement', match: [/snap\.licdn\.com/], policy: /linkedin/i },
  { id: 'clarity', name: 'Microsoft Clarity', kind: 'tracker', does: 'session recording', match: [pkg('@microsoft/clarity'), /clarity\.ms/], policy: /clarity/i },
  { id: 'hotjar', name: 'Hotjar', kind: 'tracker', does: 'session recording', match: [pkg('@hotjar/browser', 'react-hotjar'), /static\.hotjar\.com/], policy: /hotjar/i },
  { id: 'posthog', name: 'PostHog', kind: 'tracker', does: 'product analytics', match: [pkg('posthog-js', 'posthog-node', 'posthog-react-native'), /posthog\.com\/static|\bposthog\.init\(/], policy: /posthog/i },
  { id: 'mixpanel', name: 'Mixpanel', kind: 'tracker', does: 'product analytics', match: [pkg('mixpanel', 'mixpanel-browser'), /cdn\.mxpnl\.com/], policy: /mixpanel/i },
  { id: 'amplitude', name: 'Amplitude', kind: 'tracker', does: 'product analytics', match: [pkg('@amplitude/[\\w-]+', 'amplitude-js')], policy: /amplitude/i },
  { id: 'segment', name: 'Segment', kind: 'tracker', does: 'event routing', match: [pkg('@segment/[\\w-]+'), /cdn\.segment\.com/], policy: /segment/i },
  { id: 'vercel-analytics', name: 'Vercel Analytics', kind: 'quiet', does: 'web analytics', match: [pkg('@vercel/analytics', '@vercel/speed-insights')], policy: /vercel/i },
  { id: 'plausible', name: 'Plausible', kind: 'quiet', does: 'web analytics', match: [pkg('next-plausible', 'plausible-tracker'), /plausible\.io\/js/], policy: /plausible/i },
  { id: 'openai', name: 'OpenAI', kind: 'llm', does: 'LLM inference', match: [pkg('openai', '@ai-sdk/openai', '@langchain/openai'), py('openai', 'langchain_openai'), /api\.openai\.com/], policy: /openai|chatgpt/i },
  { id: 'anthropic', name: 'Anthropic', kind: 'llm', does: 'LLM inference', match: [pkg('@anthropic-ai/[\\w-]+', '@ai-sdk/anthropic', '@langchain/anthropic'), py('anthropic', 'langchain_anthropic'), /api\.anthropic\.com/], policy: /anthropic|claude/i },
  { id: 'gemini', name: 'Google Gemini', kind: 'llm', does: 'LLM inference', match: [pkg('@google/generative-ai', '@google/genai', '@ai-sdk/google'), py('google\\.generativeai', 'google\\.genai'), /generativelanguage\.googleapis\.com/], policy: /gemini|google ai|google.{0,20}generative/i },
  { id: 'groq', name: 'Groq', kind: 'llm', does: 'LLM inference', match: [pkg('groq-sdk', '@ai-sdk/groq'), py('groq'), /api\.groq\.com/], policy: /groq/i },
  { id: 'mistral', name: 'Mistral', kind: 'llm', does: 'LLM inference', match: [pkg('@mistralai/mistralai', '@ai-sdk/mistral'), py('mistralai'), /api\.mistral\.ai/], policy: /mistral/i },
  { id: 'openrouter', name: 'OpenRouter', kind: 'llm', does: 'LLM routing', match: [pkg('@openrouter/[\\w-]+'), /openrouter\.ai\/api/], policy: /openrouter/i },
  { id: 'elevenlabs', name: 'ElevenLabs', kind: 'llm', does: 'voice generation', match: [pkg('elevenlabs', '@elevenlabs/[\\w-]+'), /api\.elevenlabs\.io/], policy: /elevenlabs/i },
  { id: 'supabase', name: 'Supabase', kind: 'host', does: 'database and sign-in', match: [pkg('@supabase/[\\w-]+'), py('supabase')], policy: /supabase/i },
  { id: 'firebase', name: 'Firebase', kind: 'host', does: 'database and sign-in', match: [pkg('firebase/(?!analytics)[\\w-]+', 'firebase-admin', '@react-native-firebase/[\\w-]+'), /gstatic\.com\/firebasejs/], policy: /firebase|google cloud/i },
  { id: 'clerk', name: 'Clerk', kind: 'host', does: 'sign-in', match: [pkg('@clerk/[\\w-]+')], policy: /clerk/i },
  { id: 'auth0', name: 'Auth0', kind: 'host', does: 'sign-in', match: [pkg('@auth0/[\\w-]+')], policy: /auth0|okta/i },
  { id: 's3', name: 'Amazon S3', kind: 'host', does: 'file storage', match: [pkg('@aws-sdk/client-s3', 'aws-sdk'), py('boto3')], policy: /amazon|aws\b/i },
  { id: 'cloudinary', name: 'Cloudinary', kind: 'host', does: 'image storage', match: [pkg('cloudinary', 'next-cloudinary'), /api\.cloudinary\.com/], policy: /cloudinary/i },
  { id: 'stripe', name: 'Stripe', kind: 'service', does: 'payments', match: [pkg('stripe', '@stripe/[\\w-]+'), py('stripe'), /js\.stripe\.com/], policy: /stripe/i },
  { id: 'razorpay', name: 'Razorpay', kind: 'service', does: 'payments', match: [pkg('razorpay'), py('razorpay'), /checkout\.razorpay\.com/], policy: /razorpay/i },
  { id: 'resend', name: 'Resend', kind: 'service', does: 'email', match: [pkg('resend'), py('resend')], policy: /resend/i },
  { id: 'sendgrid', name: 'SendGrid', kind: 'service', does: 'email', match: [pkg('@sendgrid/[\\w-]+'), py('sendgrid')], policy: /sendgrid|twilio/i },
  { id: 'twilio', name: 'Twilio', kind: 'service', does: 'SMS and calls', match: [pkg('twilio'), py('twilio')], policy: /twilio/i },
  { id: 'msg91', name: 'MSG91', kind: 'service', does: 'SMS', match: [/(?:api|control)\.msg91\.com/], policy: /msg91/i },
  { id: 'ip-lookup', name: 'an IP lookup service', kind: 'service', does: 'sees each visitor’s IP address', match: [/api\d*\.ipify\.org|ipapi\.co|ip-api\.com|ipinfo\.io|ipgeolocation\.io/], policy: /ipify|ipapi|ip-api|ipinfo|ip (?:address )?(?:lookup|geolocation)/i },
  { id: 'sentry', name: 'Sentry', kind: 'service', does: 'error reports', match: [pkg('@sentry/[\\w-]+'), py('sentry_sdk')], policy: /sentry/i },
  { id: 'intercom', name: 'Intercom', kind: 'tracker', does: 'support chat', match: [pkg('@intercom/[\\w-]+', 'react-use-intercom'), /widget\.intercom\.io/], policy: /intercom/i },
];

/* names: identifiers in forms, schemas and request bodies. policy: how a notice might describe it. */
export const DATA = [
  { id: 'email', name: 'Email address', names: 'e_?mail(?:_?(?:address|id))?|user_?email', policy: /e-?mail/i },
  { id: 'phone', name: 'Phone number', names: '(?:phone|mobile|whatsapp)(?:_?(?:number|no))?', policy: /phone|mobile|contact number|whatsapp/i },
  { id: 'name', name: 'Name', names: '(?:first|last|full|user|display)_?name', policy: /\bnames?\b/i },
  { id: 'address', name: 'Postal address', names: '(?:street|home|postal|shipping|billing)?_?address(?:_?line_?\\d)?|pin_?code|zip_?code|postal_?code', policy: /postal|pin ?code|(?<!e-?mail |web |ip )\baddress/i },
  { id: 'location', name: 'Precise location', names: 'latitude|longitude|geo_?location|lat_?lng', policy: /location|gps/i, api: /navigator\.geolocation|expo-location/ },
  { id: 'dob', name: 'Date of birth', names: 'dob|date_?of_?birth|birth_?(?:date|day|time)', policy: /birth|\bage\b/i },
  { id: 'gov', name: 'Government ID', names: 'aadhaa?r(?:_?(?:number|no))?|pan_?(?:number|no|card)|passport(?:_?(?:number|no))?|ssn|voter_?id', policy: /aadhaa?r|\bpan\b|passport|government.{0,12}id|identity document/i, sensitive: true },
  { id: 'finance', name: 'Income or bank details', names: '(?:annual_?)?income|salary|bank_?account|account_?number|ifsc|iban|card_?number|cvv', policy: /income|salary|bank|financial|card/i, sensitive: true },
  { id: 'health', name: 'Health information', names: 'diagnosis|symptoms?|medical_?(?:history|record|condition)|medications?|blood_?group|heart_?rate|menstrual\\w*', policy: /health|medical/i, sensitive: true },
  { id: 'belief', name: 'Caste, religion or ethnicity', names: 'caste|sub_?caste|gotra|religion|ethnicity', policy: /caste|religio|ethnic/i, sensitive: true },
  { id: 'gender', name: 'Gender or orientation', names: 'gender|sex|sexual_?orientation', policy: /gender|\bsex\b|orientation/i, sensitive: true },
  { id: 'media', name: 'Camera or microphone', names: 'selfie|face_?(?:descriptor|embedding|image)|voice_?(?:print|sample)', policy: /camera|photo|image|voice|audio|biometric/i, api: /getUserMedia\(|expo-camera/ },
  { id: 'password', name: 'Password', names: 'password|passwd', policy: /password|credentials|account information/i },
];

/* DPDP references: the Digital Personal Data Protection Act 2023 and Rules 2025. */
export const LAWS = {
  dpdp: { name: 'DPDP', full: 'India: Digital Personal Data Protection Act 2023 and Rules 2025', from: '2027-05-13' },
  gdpr: { name: 'GDPR', full: 'EU and UK: General Data Protection Regulation and ePrivacy rules' },
  ccpa: { name: 'CCPA', full: 'California: Consumer Privacy Act' },
};
