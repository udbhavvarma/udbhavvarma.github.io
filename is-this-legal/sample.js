/* A made-up app with the mistakes that turn up in quickly built products. Used by the page and by the tests. */
export const SAMPLE_NAME = 'TiffinPal, a made-up food app';
export const SAMPLE = [
  { path: 'app/layout.tsx', text: `import { Analytics } from '@vercel/analytics/react';
import Script from 'next/script';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-TIFFIN" />
        <Script id="pixel">{\`fbq('init', '000000000'); fbq('track', 'PageView');\`}</Script>
        <Analytics />
      </body>
    </html>
  );
}
` },
  { path: 'app/signup/page.tsx', text: `export default function Signup() {
  return (
    <form action="/api/signup" method="post">
      <h1>Hot lunch for students and offices</h1>
      <input name="full_name" required />
      <input type="email" name="email" required />
      <input type="tel" name="phone" required />
      <input name="address" />
      <input type="date" name="dob" />
      <input type="password" name="password" />
      <label>
        <input type="checkbox" name="marketing" defaultChecked />
        Send me WhatsApp offers
      </label>
      <button>Create account</button>
    </form>
  );
}
` },
  { path: 'app/api/signup/route.ts', text: `import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: Request) {
  const user = await req.json();
  console.log('new signup', user.email, user.phone);
  await db.from('users').insert(user);
  await new Resend(process.env.RESEND_KEY).emails.send({ to: user.email, subject: 'Welcome' });
  return Response.json({ ok: true });
}
` },
  { path: 'app/api/meal-plan/route.ts', text: `import OpenAI from 'openai';

const openai = new OpenAI();

export async function POST(req: Request) {
  const { profile, diagnosis } = await req.json();
  const plan = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: \`Plan lunches for \${JSON.stringify(profile)} with \${diagnosis}\` }],
  });
  return Response.json(plan.choices[0].message);
}
` },
  { path: 'supabase/schema.sql', text: `create table users (
  id uuid primary key,
  full_name text,
  email text,
  phone text,
  address text,
  dob date,
  diagnosis text,
  password text
);

create table orders (
  id uuid primary key,
  user_id uuid references users(id) on delete cascade,
  address text,
  total integer
);
` },
  { path: 'app/privacy/page.tsx', text: `export default function Privacy() {
  return (
    <main>
      <h1>Privacy Policy</h1>
      <p>TiffinPal respects your privacy. We collect personal information such as your name, email address and phone number when you create an account, so that we can deliver your lunch and tell you when it is on the way.</p>
      <p>We use Google Analytics to understand how people use the site. We never sell your data. We keep your information for as long as necessary to provide the service and meet our obligations.</p>
      <p>By using TiffinPal you agree to this policy, which we may update from time to time.</p>
    </main>
  );
}
` },
];
