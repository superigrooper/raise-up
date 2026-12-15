"use client";

import { type ChangeEvent, useEffect, useState } from "react";
import AppDialog from "@/components/AppDialog";
import {
  type AppBackup,
  createAppBackup,
  parseAppBackup,
  restoreAppBackup,
} from "@/lib/appBackup";
import downloadBlob from "@/utils/downloadBlob";

type PersistenceStatus =
  | "checking"
  | "granted"
  | "available"
  | "denied"
  | "unsupported"
  | "error";

const panelClass =
  "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm navy:border-slate-800 navy:bg-[#121224]";
const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#e94560] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d83b55] disabled:cursor-not-allowed disabled:opacity-50";

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Произошла неизвестная ошибка.";
}

export default function BackupPage() {
  const [backupPreview, setBackupPreview] = useState<AppBackup | null>(null);
  const [backupFileName, setBackupFileName] = useState("");
  const [message, setMessage] = useState("");
  const [persistenceStatus, setPersistenceStatus] =
    useState<PersistenceStatus>("checking");
  const [isRequestingPersistence, setIsRequestingPersistence] = useState(false);
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const storageManager = navigator.storage;

    if (
      !storageManager ||
      typeof storageManager.persisted !== "function" ||
      typeof storageManager.persist !== "function"
    ) {
      setPersistenceStatus("unsupported");
      return () => {
        isMounted = false;
      };
    }

    void storageManager
      .persisted()
      .then((isPersisted) => {
        if (isMounted) {
          setPersistenceStatus(isPersisted ? "granted" : "available");
        }
      })
      .catch(() => {
        if (isMounted) setPersistenceStatus("error");
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCreateBackup = () => {
    try {
      const backup = createAppBackup(window.localStorage);
      const content = JSON.stringify(backup, null, 2);
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(
        new Blob([content], { type: "application/json;charset=utf-8" }),
        `raise-up-backup-${date}.json`,
      );
      setMessage("Резервная копия подготовлена и загружается на устройство.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setBackupPreview(null);
    setBackupFileName("");
    setMessage("");

    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setMessage("Файл слишком большой. Максимальный размер — 25 МБ.");
      event.target.value = "";
      return;
    }

    try {
      const backup = parseAppBackup(await file.text());
      setBackupPreview(backup);
      setBackupFileName(file.name);
      setMessage("Файл проверен. Данные готовы к восстановлению.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      event.target.value = "";
    }
  };

  const handleRestore = () => {
    if (!backupPreview) return;
    setIsRestoreDialogOpen(true);
  };

  const handleConfirmRestore = () => {
    if (!backupPreview) return;

    try {
      restoreAppBackup(window.localStorage, backupPreview);
      setIsRestoreDialogOpen(false);
      window.location.reload();
    } catch (error) {
      setIsRestoreDialogOpen(false);
      setMessage(getErrorMessage(error));
    }
  };

  const handleRequestPersistence = async () => {
    if (typeof navigator.storage?.persist !== "function") {
      setPersistenceStatus("unsupported");
      return;
    }

    setIsRequestingPersistence(true);
    try {
      const isGranted = await navigator.storage.persist();
      setPersistenceStatus(isGranted ? "granted" : "denied");
    } catch {
      setPersistenceStatus("error");
    } finally {
      setIsRequestingPersistence(false);
    }
  };

  const persistenceText: Record<PersistenceStatus, string> = {
    checking: "Проверяем настройки браузера…",
    granted: "Браузер предоставил постоянное хранилище для данных сайта.",
    available:
      "Браузер поддерживает запрос постоянного хранилища, но пока его не предоставил.",
    denied: "Браузер не предоставил постоянное хранилище.",
    unsupported:
      "Этот браузер не поддерживает запрос постоянного хранилища. Регулярно сохраняйте резервные копии.",
    error: "Не удалось проверить разрешение браузера.",
  };

  const canRequestPersistence =
    persistenceStatus === "available" || persistenceStatus === "denied";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:py-10">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e94560]">
          Данные приложения
        </p>
        <h1 className="mt-2 text-3xl font-black text-gray-900 navy:text-slate-100">
          Данные и резервные копии
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 navy:text-slate-300">
          Все настройки и результаты RAISE-UP хранятся в браузере на этом
          устройстве. Резервная копия помогает перенести данные на другое
          устройство или восстановить их после очистки браузера.
        </p>
      </div>

      <div className="grid gap-4">
        <section className={panelClass}>
          <h2 className="text-lg font-bold text-gray-900 navy:text-slate-100">
            Скачать резервную копию
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
            Один JSON-файл содержит настройки классического таймера и его
            пользовательские структуры, прогресс и историю H.O.R.S.E., все
            турниры и шаблоны, а также сохранённые списки игроков.
          </p>
          <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
            Файл формируется прямо в браузере и никуда не отправляется.
          </p>
          <button
            type="button"
            onClick={handleCreateBackup}
            className={`${buttonClass} mt-4`}
          >
            Скачать резервную копию
          </button>
        </section>

        <section className={panelClass}>
          <h2 className="text-lg font-bold text-gray-900 navy:text-slate-100">
            Восстановить данные
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
            Выберите ранее скачанный файл RAISE-UP. Перед записью приложение
            проверит формат и совместимость резервной копии. Восстановление
            заменит текущие данные; после него страница перезагрузится.
          </p>
          <label
            htmlFor="backup-file"
            className="mt-4 block text-sm font-semibold text-gray-700 navy:text-slate-200"
          >
            Файл резервной копии
          </label>
          <input
            id="backup-file"
            data-testid="backup-file-input"
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="mt-2 block w-full rounded-xl border border-gray-300 bg-gray-50 p-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-200 file:px-3 file:py-2 file:text-sm file:font-bold navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:file:bg-slate-700"
          />
          {backupPreview && (
            <div
              data-testid="backup-preview"
              className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4 navy:border-slate-700 navy:bg-slate-900"
            >
              <p className="font-bold text-gray-900 navy:text-slate-100">
                {backupFileName}
              </p>
              <p className="mt-1 text-sm text-gray-600 navy:text-slate-300">
                Создана:{" "}
                {new Intl.DateTimeFormat("ru-RU", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(backupPreview.createdAt))}
              </p>
              <p className="mt-2 text-xs leading-5 text-gray-500 navy:text-slate-400">
                В файле найдены все четыре раздела локальных данных. При
                восстановлении отсутствующие в копии хранилища будут очищены.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleRestore}
            disabled={!backupPreview}
            className={`${buttonClass} mt-4`}
          >
            Восстановить из файла
          </button>
        </section>

        <section className={panelClass}>
          <h2 className="text-lg font-bold text-gray-900 navy:text-slate-100">
            Постоянное хранилище браузера
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
            Браузер может защищать данные сайта от автоматической очистки при
            нехватке места. RAISE-UP автоматически запрашивает постоянное
            хранилище при запуске. Здесь можно повторить запрос вручную. Решение
            о предоставлении защиты принимает сам браузер.
          </p>
          <p
            data-testid="storage-persistence-status"
            className="mt-3 text-sm font-semibold text-gray-700 navy:text-slate-200"
          >
            {persistenceText[persistenceStatus]}
          </p>
          <button
            type="button"
            onClick={handleRequestPersistence}
            disabled={!canRequestPersistence || isRequestingPersistence}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:border-[#e94560] hover:text-[#e94560] disabled:cursor-not-allowed disabled:opacity-50 navy:border-slate-700 navy:text-slate-200"
          >
            {isRequestingPersistence
              ? "Отправляем запрос…"
              : persistenceStatus === "granted"
                ? "Постоянное хранилище предоставлено"
                : "Запросить постоянное хранилище"}
          </button>
        </section>

        <p className="px-1 text-xs leading-5 text-gray-500 navy:text-slate-400">
          Постоянное хранилище не является гарантией сохранности данных и может
          быть недоступно в некоторых браузерах. Храните резервные копии
          отдельно от устройства, на котором проводится турнир.
        </p>

        {message && (
          <output
            aria-live="polite"
            className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
          >
            {message}
          </output>
        )}
      </div>
      {isRestoreDialogOpen && backupPreview && (
        <AppDialog
          title="Восстановить резервную копию?"
          description={`Восстановить данные из файла «${backupFileName}»? Текущие турниры, настройки, прогресс H.O.R.S.E. и списки игроков будут заменены содержимым резервной копии.`}
          confirmLabel="Восстановить"
          cancelLabel="Отмена"
          danger
          onConfirm={handleConfirmRestore}
          onCancel={() => setIsRestoreDialogOpen(false)}
        />
      )}
    </main>
  );
}
