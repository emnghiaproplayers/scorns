import { AfterLogin } from '@/components/auth/after-login';

export default function AfterLoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <AfterLogin />
    </main>
  );
}
