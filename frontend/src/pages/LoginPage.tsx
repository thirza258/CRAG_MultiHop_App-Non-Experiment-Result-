import React, { useState } from "react";
import  service  from "../services/service";
import { useNavigate } from "react-router-dom";
import { useSeo } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { isLocale, localizedPath, useLocale } from "../i18n/locales";

const LoginPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email) {
      alert(t("missingFields", { defaultValue: "Please enter both username and email." }));
      return;
    }
    service.signUp(email, username, locale)
      .then(async response => {
        if (response.status !== 200 && response.status !== 201) {
          throw new Error(response.message);
        }
        const { username, email } = response.data;
        const savedPreference = await service.getPreferredLanguage(username).catch(() => null);
        const preferredLanguage = isLocale(savedPreference?.language) ? savedPreference.language : locale;

        localStorage.setItem("username", username);
        localStorage.setItem("email", email);
        localStorage.setItem("app_locale", preferredLanguage);

        navigate(localizedPath("/chat", preferredLanguage));
      })
      .catch(error => {
        console.error("Sign-up request failed:", error);
        navigate(localizedPath("/error", locale), {
          state: {
            status: error?.response?.status || 500,
            error: t("signUpFailed", { defaultValue: "Sign up failed." }),
            message: t("signUpFailed", { defaultValue: "Sign up failed." }),
          }
        });
      });
  }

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
          className="w-full rounded bg-[hsl(var(--primary))] py-2 text-sm font-medium text-[hsl(var(--primary-foreground))] transition-opacity hover:opacity-90"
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
    </div>
  );
};

export default LoginPage;
