import { Suspense } from 'react';
import { SignInSheet } from './_sheet';

export default function SignInPage() {
  return (
    <Suspense>
      <SignInSheet />
    </Suspense>
  );
}
