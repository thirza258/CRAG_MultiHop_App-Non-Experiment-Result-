import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import service from "../services/service";
import { useNavigate } from "react-router-dom";
import { useSeo } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { isLocale, localizedPath, useLocale } from "../i18n/locales";

type ErrorPopupState = {
  title: string;
  message: string;
  hint?: string;
  focusField?: "username" | "email";
};

const LoginPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorPopup, setErrorPopup] = useState<ErrorPopupState | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const locale = useLocale();
  const { t } = useTranslation("authentication");

  useSeo({
    title: "Sign in | CRAG MultiHop RAG",
    description:
      "Sign in with a username and email to start chatting with your documents.",
    path: "/login",
    noindex: true,
  });

  const closeErrorPopup = useCallback(() => {
    const field = errorPopup?.focusField;
    setErrorPopup(null);
    if (field === "username") {
      usernameRef.current?.focus();
    } else if (field === "email") {
      emailRef.current?.focus();
    }
  }, [errorPopup]);

  useEffect(() => {
    if (!errorPopup) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeErrorPopup();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [errorPopup, closeErrorPopup]);

  const buildErrorPopup = (error: unknown, enteredUsername: string, enteredEmail: string): ErrorPopupState => {
    const err = error as {
      response?: {
        status?: number;
        data?: {
          message?: string;
          data?: { code?: string; field?: string };
        };
      };
    };
    const status = err?.response?.status;
    const payload = err?.response?.data;
    const code = payload?.data?.code;
    const serverMessage = typeof payload?.message === "string" ? payload.message : "";
    const lower = serverMessage.toLowerCase();

    const isDuplicateUsername =
      code === "duplicate_username" ||
      (lower.includes("username") &&
        (lower.includes("unique") || lower.includes("duplicate") || lower.includes("already")));
    if (isDuplicateUsername) {
      return {
        title: t("duplicateUsernameTitle", { defaultValue: "Username already taken" }),
        message: t("duplicateUsernameMessage", {
          username: enteredUsername,
          defaultValue: 'The username "{{username}}" is already registered with a different email address.',
        }),
        hint: t("duplicateUsernameHint", {
          defaultValue: "Use the email originally linked to this username, or choose a different username.",
        }),
        focusField: "username",
      };
    }

    const isDuplicateEmail =
      code === "duplicate_email" ||
      (lower.includes("email") &&
        (lower.includes("unique") || lower.includes("duplicate") || lower.includes("already")));
    if (isDuplicateEmail) {
      return {
        title: t("duplicateEmailTitle", { defaultValue: "Email already registered" }),
        message: t("duplicateEmailMessage", {
          email: enteredEmail,
          defaultValue: 'The email "{{email}}" is already registered with a different username.',
        }),
        hint: t("duplicateEmailHint", {
          defaultValue: "Sign in with the username linked to this email, or use a different email address.",
        }),
        focusField: "email",
      };
    }

    if (status === 400) {
      return {
        title: t("invalidSignUpTitle", { defaultValue: "Invalid sign-in details" }),
        message: t("invalidSignUpMessage", {
          defaultValue: "Please check that your username and email address are valid and try again.",
        }),
        focusField: "email",
      };
    }

    return {
      title: t("signUpFailedTitle", { defaultValue: "Could not sign in" }),
      message: serverMessage || t("signUpFailed", { defaultValue: "Sign up failed." }),
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (!trimmedUsername || !trimmedEmail) {
      setErrorPopup({
        title: t("missingFieldsTitle", { defaultValue: "Missing details" }),
        message: t("missingFields", { defaultValue: "Please enter both username and email." }),
        focusField: !trimmedUsername ? "username" : "email",
      });
      return;
    }
    setSubmitting(true);
    service.signUp(trimmedEmail, trimmedUsername, locale)
      .then(async response => {
        if (response.status !== 200 && response.status !== 201) {
          throw new Error(response.message);
        }
        const { username: savedUsername, email: savedEmail } = response.data;
        const savedPreference = await service.getPreferredLanguage(savedUsername).catch(() => null);
        const preferredLanguage = isLocale(savedPreference?.language) ? savedPreference.language : locale;

        localStorage.setItem("username", savedUsername);
        localStorage.setItem("email", savedEmail);
        localStorage.setItem("app_locale", preferredLanguage);

        navigate(localizedPath("/chat", preferredLanguage));
      })
      .catch(error => {
        console.error("Sign-up request failed:", error);
        setErrorPopup(buildErrorPopup(error, trimmedUsername, trimmedEmail));
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[hsl(var(--background))] px-4">
      <form
        className="w-80 space-y-4 rounded border border-[hsl(var(--border))] p-8"
        onSubmit={handleSubmit}
      >
        <h1 className="mb-1 text-center text-xl font-semibold">{t("signIn", { defaultValue: "Sign in" })}</h1>
        <p className="mb-6 text-center text-sm text-[hsl(var(--muted-foreground))]">{t("researchBuild", { defaultValue: "CRAG MultiHop RAG — research build" })}</p>
        <div className="my-4 h-px w-full bg-[hsl(var(--border))]" />
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]" htmlFor="username">
            {t("username", { defaultValue: "Username" })}
          </label>
          <input
            ref={usernameRef}
            id="username"
            type="text"
            className="w-full rounded border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))]"
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoComplete="username"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-[hsl(var(--foreground))]" htmlFor="email">
            {t("email", { defaultValue: "Email" })}
          </label>
          <input
            ref={emailRef}
            id="email"
            type="email"
            className="w-full rounded border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))]"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-[hsl(var(--primary))] py-2 text-sm font-medium text-[hsl(var(--primary-foreground))] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {t("login", { defaultValue: "Log in" })}
        </button>
        <button
          type="button"
          onClick={() => navigate(localizedPath("/", locale))}
          className="mt-2 w-full rounded border border-[hsl(var(--border))] py-2 text-sm font-medium text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
        >
          {t("goBack", { defaultValue: "Go Back" })}
        </button>
      </form>

      {errorPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(var(--foreground))]/30 px-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="signup-error-title"
          aria-describedby="signup-error-desc"
          onClick={closeErrorPopup}
        >
          <div
            className="relative w-full max-w-md rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 text-[hsl(var(--card-foreground))] shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeErrorPopup}
              aria-label={t("closePopup", { defaultValue: "Close" })}
              className="absolute right-4 top-4 rounded p-1 text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 pr-4">
                <h2 id="signup-error-title" className="text-base font-semibold">
                  {errorPopup.title}
                </h2>
                <p id="signup-error-desc" className="text-sm text-[hsl(var(--foreground))]">
                  {errorPopup.message}
                </p>
                {errorPopup.hint && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    {errorPopup.hint}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                autoFocus
                onClick={closeErrorPopup}
                className="rounded bg-[hsl(var(--primary))] px-4 py-2 text-sm font-medium text-[hsl(var(--primary-foreground))] transition-opacity hover:opacity-90"
              >
                {t("tryAgain", { defaultValue: "Got it, edit details" })}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
