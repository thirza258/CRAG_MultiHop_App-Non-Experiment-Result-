import React, { RefObject, ChangeEvent } from "react";
import { useTranslation } from "react-i18next";


interface FileUploadProps {
  inputRef: RefObject<HTMLInputElement>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
  fileName?: string;
  onClear?: () => void;
}
  
export const FileUploadSection: React.FC<FileUploadProps> = ({
  inputRef,
  onChange,
  disabled,
  fileName,
  onClear,
}) => {
  const { t } = useTranslation("chat");
  return (
  <div className="mb-2 w-full">
    <label
      htmlFor="file-upload"
      className="block text-sm font-medium mb-2"
    >
      {t("uploadFile", { defaultValue: "Upload File" })}
    </label>

    <div className="flex items-center gap-2">
      <input
        id="file-upload"
        type="file"
        accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
        ref={inputRef}
        onChange={onChange}
        disabled={disabled}
        className={`flex-1 rounded border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-2 text-sm ${
          disabled ? "cursor-not-allowed bg-[hsl(var(--muted))] opacity-50" : ""
        }`}
      />

      {fileName && !disabled && (
        <button
          type="button"
          onClick={onClear}
          className="text-sm text-[hsl(var(--primary))] hover:underline"
        >
          {t("remove", { defaultValue: "Remove" })}
        </button>
      )}
    </div>
    <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{t("acceptedFileTypes", { defaultValue: "PDF, TXT, or Markdown · up to 20 MB" })}</p>

    {fileName && (
      <p className="mt-1 truncate text-sm text-[hsl(var(--muted-foreground))]">
        {t("selectedFile", { name: fileName, defaultValue: `Selected: ${fileName}` })}
      </p>
    )}
  </div>
  );
}


export default FileUploadSection;
