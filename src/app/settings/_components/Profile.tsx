"use client";

import { useRef, useState, useTransition } from "react";
import toast from "react-hot-toast";
import {
  discard_photo,
  PHOTO_ACCEPT,
  PHOTO_HINT,
  photo_problem,
  upload_photo,
  UPLOAD_FAILED,
} from "@/app/inventory/photo";
import { NO_ANSWER, try_action } from "@/app/inventory/try-action";
import PhoneInput from "@/components/PhoneInput";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  updatePassword,
  updateProfile,
  updateProfilePicture,
} from "../actions";

type ProfileUser = {
  name: string;
  email: string;
  number: string;
  image: string;
  role: string;
};

/** What somebody can change about their own account. */
export default function Profile({ user }: { user: ProfileUser }) {
  return (
    <>
      <Details user={user} />
      <Password />
    </>
  );
}

function split_name(name: string) {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  return { first, last: rest.join(" ") };
}

function Details({ user }: { user: ProfileUser }) {
  // The menu shows the same name and photo from its own copy of the session.
  const { refetch } = authClient.useSession();
  const saved = {
    ...split_name(user.name),
    phone: user.number.replace(/^\+252\s*/, ""),
  };
  const [first, setFirst] = useState(saved.first);
  const [last, setLast] = useState(saved.last);
  const [phone, setPhone] = useState(saved.phone);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  const changed =
    first.trim() !== saved.first ||
    last.trim() !== saved.last ||
    phone.trim() !== saved.phone;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !changed) return;

    const form_data = new FormData(event.currentTarget);
    // The phone box always sends its country code, even with no number.
    if (phone.trim() === "") form_data.set("number", "");

    setError(undefined);
    startSaving(async () => {
      const result = await try_action(updateProfile(null, form_data));
      if (result?.status === "success") {
        toast.success(result.message);
        refetch();
      } else {
        setError(result?.message ?? NO_ANSWER);
      }
    });
  };

  return (
    <Card>
      <CardHeader
        title="Your details"
        note={user.role === "ADMIN" ? "Admin" : "Seller"}
      />

      <ProfilePhoto user={user} onSaved={() => refetch()} />

      <form
        onSubmit={submit}
        className="flex flex-col gap-4 border-t border-border p-5"
      >
        <FormError>{error}</FormError>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="profile-first-name">
            <Input
              id="profile-first-name"
              name="firstName"
              autoComplete="given-name"
              value={first}
              onChange={(event) => setFirst(event.target.value)}
              required
            />
          </Field>
          <Field label="Last name" htmlFor="profile-last-name">
            <Input
              id="profile-last-name"
              name="lastName"
              autoComplete="family-name"
              value={last}
              onChange={(event) => setLast(event.target.value)}
            />
          </Field>
          <Field label="Phone" htmlFor="profile-phone">
            <PhoneInput
              id="profile-phone"
              name="number"
              value={phone}
              onChange={setPhone}
            />
          </Field>
          <Field
            label="Email"
            htmlFor="profile-email"
            hint="You sign in with this. It can't be changed here."
          >
            <Input
              id="profile-email"
              type="email"
              value={user.email}
              readOnly
              className="bg-muted text-muted-foreground"
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" pending={saving} disabled={!changed}>
            Save details
          </Button>
          {!changed && !saving && (
            <p className="text-faint">Nothing has changed</p>
          )}
        </div>
      </form>
    </Card>
  );
}

/** Saved as soon as a photo is chosen, apart from the rest of the details. */
function ProfilePhoto({
  user,
  onSaved,
}: {
  user: ProfileUser;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const file_input = useRef<HTMLInputElement>(null);

  const choose_photo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again after a failed upload.
    event.target.value = "";
    if (!file) return;

    const problem = photo_problem(file);
    if (problem) {
      setError(problem);
      return;
    }

    setError(undefined);
    startTransition(async () => {
      const uploaded = await upload_photo(file);
      if (!uploaded) {
        setError(UPLOAD_FAILED);
        return;
      }
      const result = await try_action(
        updateProfilePicture(uploaded.url, uploaded.publicId),
      );
      if (result?.status === "success") {
        toast.success(result.message);
        onSaved();
      } else {
        discard_photo(uploaded.publicId);
        setError(result?.message ?? NO_ANSWER);
      }
    });
  };

  const remove_photo = () => {
    setError(undefined);
    startTransition(async () => {
      const result = await try_action(updateProfilePicture("", ""));
      if (result?.status === "success") {
        toast.success(result.message);
        onSaved();
      } else {
        setError(result?.message ?? NO_ANSWER);
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-4 px-5 pt-1 pb-5">
      <Avatar name={user.name} image={user.image} size={64} />
      <div className="flex min-w-0 flex-col gap-1.5">
        <input
          ref={file_input}
          type="file"
          accept={PHOTO_ACCEPT}
          onChange={choose_photo}
          className="hidden"
          tabIndex={-1}
          aria-hidden
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            pending={pending}
            onClick={() => file_input.current?.click()}
          >
            {pending ? "Saving photo" : user.image ? "Change photo" : "Add photo"}
          </Button>
          {user.image && !pending && (
            <Button variant="ghost" size="sm" onClick={remove_photo}>
              Remove
            </Button>
          )}
        </div>
        {error ? (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-xs text-faint">{PHOTO_HINT}</p>
        )}
      </div>
    </div>
  );
}

const MIN_PASSWORD_LENGTH = 8;

function Password() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  const mismatch = again !== "" && next !== again;
  // Why the button can't be pressed yet, shown next to it.
  const waiting_for =
    current === "" || next === "" || again === ""
      ? "Fill in all three boxes"
      : next.length < MIN_PASSWORD_LENGTH
        ? "The new password is too short"
        : mismatch
          ? "The new passwords have to match"
          : null;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || waiting_for) return;

    const form_data = new FormData(event.currentTarget);
    setError(undefined);
    startSaving(async () => {
      const result = await try_action(updatePassword(null, form_data));
      if (result?.status === "success") {
        toast.success(result.message);
        setCurrent("");
        setNext("");
        setAgain("");
      } else {
        setError(result?.message ?? NO_ANSWER);
      }
    });
  };

  return (
    <Card>
      <CardHeader
        title="Password"
        note="Changing it signs you out on your other devices"
      />

      <form
        onSubmit={submit}
        className="flex flex-col gap-4 border-t border-border p-5"
      >
        <FormError>{error}</FormError>

        <Field
          label="Current password"
          htmlFor="current-password"
          className="sm:max-w-[calc(50%-0.5rem)]"
        >
          <Input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="New password"
            htmlFor="new-password"
            hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          >
            <Input
              id="new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </Field>
          <Field
            label="New password again"
            htmlFor="confirm-password"
            // Quiet until the second one is as long as the first.
            error={
              mismatch && again.length >= next.length && "These don't match."
            }
          >
            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={again}
              onChange={(event) => setAgain(event.target.value)}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            variant="outline"
            pending={saving}
            disabled={waiting_for !== null}
          >
            Change password
          </Button>
          {waiting_for && !saving && (
            <p className="text-faint">{waiting_for}</p>
          )}
        </div>
      </form>
    </Card>
  );
}
