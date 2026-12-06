import { SharedLayout } from './shared-layout'

export const LoginScreen = ({ error }: { error?: string }) => (
  <SharedLayout title="Sign in">
    <section class="card narrow">
      <h1>Sign in</h1>
      <p class="muted">Check your invoices, consumption and payments.</p>
      {error ? (
        <p role="alert" safe>
          {error}
        </p>
      ) : null}
      <form method="post" action="/auth/login">
        <label for="username">Username</label>
        <input id="username" name="username" autocomplete="username" required />
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required />
        <button type="submit">Sign in</button>
      </form>
    </section>
  </SharedLayout>
)
