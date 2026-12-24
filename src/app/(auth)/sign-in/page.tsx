import { Suspense } from 'react';
import { SignInForm } from '@/features/access/ui/sign-in-form';

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
