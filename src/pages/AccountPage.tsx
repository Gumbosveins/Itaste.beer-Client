import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { RequireSignIn } from "../components/RequireSignIn";
import { Button, TopBar } from "../components/ui";
import { CountBadge } from "../components/CountBadge";
import { isWine } from "../lib/brand";
import {
  deleteAccount,
  hasFeature,
  signOut,
  useFriendRequestCount,
  type Account,
} from "../lib/account";

export default function AccountPage() {
  return (
    <RequireSignIn>
      {(account) => <AccountDetails account={account} />}
    </RequireSignIn>
  );
}

function AccountDetails({ account }: { account: Account }) {
  const requestCount = useFriendRequestCount();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const leave = async () => {
    try {
      await signOut();
      navigate("/");
    } catch {
      toast.error("Could not sign out, try again");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      toast.success("Your account and cellar are deleted");
      navigate("/");
    } catch {
      toast.error("Could not delete the account, try again");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Account" />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 pb-16 pt-10">
        <div className="flex items-center gap-4">
          {account.avatarUrl ? (
            <img
              src={account.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full"
            />
          ) : (
            <span
              className="flex h-16 w-16 items-center justify-center rounded-full bg-pink font-serif text-3xl text-white"
              aria-hidden
            >
              {(account.name || account.email || "?").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-serif text-3xl font-semibold">
              {account.name || "Your account"}
            </h1>
            {account.email && (
              <div className="truncate text-muted">{account.email}</div>
            )}
          </div>
        </div>

        {!isWine && (
          <nav className="panel flex flex-col divide-y divide-line">
            <Link
              to="/list"
              className="px-5 py-4 font-semibold hover:text-pink"
            >
              My list
            </Link>
            <a
              href="https://itaste.wine/cellar"
              className="px-5 py-4 font-semibold hover:text-pink"
            >
              Wine cellar and friends on iTaste.wine
            </a>
          </nav>
        )}
        {isWine && (
          <nav className="panel flex flex-col divide-y divide-line">
            <Link
              to="/cellar"
              className="px-5 py-4 font-semibold hover:text-pink"
            >
              My cellar
            </Link>
            <Link
              to="/list"
              className="px-5 py-4 font-semibold hover:text-pink"
            >
              My list
            </Link>
            <Link
              to="/friends"
              className="px-5 py-4 font-semibold hover:text-pink"
            >
              Friends
              <CountBadge
                count={requestCount}
                label={`${requestCount} friend requests`}
              />
            </Link>
            {hasFeature(account, "ordering") && (
              <Link
                to="/suppliers"
                className="px-5 py-4 font-semibold hover:text-pink"
              >
                Suppliers
              </Link>
            )}
            {hasFeature(account, "ordering") && (
              <Link
                to="/orders"
                className="px-5 py-4 font-semibold hover:text-pink"
              >
                My orders
              </Link>
            )}
          </nav>
        )}

        <div className="flex flex-wrap gap-3">
          <Button
            variant="dark"
            className="rounded-full"
            onClick={() => void leave()}
          >
            Sign out
          </Button>
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => setConfirming(true)}
          >
            Delete account
          </Button>
        </div>
      </main>
      {confirming && (
        <ConfirmDialog
          title="Delete your account?"
          confirmLabel="Delete everything"
          busy={busy}
          onConfirm={() => void remove()}
          onCancel={() => setConfirming(false)}
        >
          Your cellar, your list and your sign in are deleted for good. Tastings
          you joined stay as they are.
        </ConfirmDialog>
      )}
    </div>
  );
}
