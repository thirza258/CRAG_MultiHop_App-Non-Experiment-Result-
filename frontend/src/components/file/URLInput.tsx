import React, { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";


interface UrlInputProps {
    value: string;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
    disabled: boolean;
  }
  
  export const UrlInputSection: React.FC<UrlInputProps> = ({
    value,
    onChange,
    disabled,
  }) => {
    const { t } = useTranslation("chat");
    return (
    <div className="mb-2">
      <label htmlFor="url-input" className="block text-sm font-medium mb-2">
        {t("enterUrl", { defaultValue: "Enter URL:" })}
      </label>
      <input
        id="url-input"
        type="text"
        value={value}
        onChange={onChange}
        placeholder="https://example.com"
        disabled={disabled}
        className={`w-full rounded border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2 text-sm text-[hsl(var(--foreground))] ${
          disabled ? "cursor-not-allowed bg-[hsl(var(--muted))] opacity-50" : ""
        }`}
      />
    </div>
    );
  };

  export default UrlInputSection;
