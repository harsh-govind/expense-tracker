"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import { Form } from "@base-ui/react/form";
import { Input as BaseInput } from "@base-ui/react/input";
import { Toggle } from "@base-ui/react/toggle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { CategoryForm } from "@/components/category/category-form";
import { RefundList } from "@/components/entry/refund-list";
import { RefundPicker } from "@/components/entry/refund-picker";
import { SplitEditor } from "@/components/entry/split-editor";
import { TagInput } from "@/components/entry/tag-input";
import { HistoryLink } from "@/components/history/history-link";
import { Icon } from "@/components/icon/icon";
import { IconTile } from "@/components/icon/icon-tile";
import { PageHeader } from "@/components/layout/page-header";
import { MoneyText } from "@/components/money/money";
import { RepeatFields } from "@/components/recurring/repeat-fields";
import { AttachmentInput } from "@/components/attachment/attachment-input";
import { RecurringActions } from "@/components/recurring/recurring-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PlainButton } from "@/components/ui/plain-button";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { TimePicker } from "@/components/ui/time-picker";
import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import { APP_CURRENCY_SYMBOL, APP_ROUTES } from "@/constants/app/app.constants";
import {
  ENTRY_LIMITS,
  ENTRY_TYPES,
  SPLIT_ME,
} from "@/constants/entry/entry.constants";
import { useCurrentTime } from "@/hooks/date/use-current-time";
import { useAction } from "@/hooks/ui/use-action";
import { addDays } from "@/lib/date/date";
import { removeEntryAction, saveEntryAction } from "@/lib/entry/entry-actions";
import { getOfflineOptions, keepEntry } from "@/lib/offline/offline-store";
import { isConnectionError } from "@/lib/offline/offline-sync";
import { undoDeleteAction } from "@/lib/history/history-actions";
import { formatMoney, parseMoney, toMoneyInput } from "@/lib/money/money";
import { saveRecurringAction } from "@/lib/recurring/recurring-actions";
import { getEvenValues } from "@/lib/split/split-values";
import { joinClassNames } from "@/lib/styles/class-names";
import type { EntryFormProps, EntryTypeName } from "@/types/entry/entry.types";
import type { RepeatState } from "@/types/recurring/recurring.types";
import type { SplitModeName } from "@/types/split/split.types";

export function EntryForm({
  entry,
  options,
  prefill,
  recurring,
  isRecurring = false,
  userId,
  onKept,
}: EntryFormProps) {
  const router = useRouter();
  const { isPending, run, confirmation } = useAction();
  const now = useCurrentTime();
  const { accounts, categories, people, tags: allTags, today } = options;
  const [type, setType] = useState<EntryTypeName>(
    entry?.type ?? prefill?.type ?? "EXPENSE",
  );
  const [amountText, setAmountText] = useState(
    entry?.amount || prefill?.amount
      ? toMoneyInput(entry?.amount ?? prefill?.amount ?? 0)
      : "",
  );
  const [title, setTitle] = useState(entry?.title ?? "");
  const [categoryId, setCategoryId] = useState(entry?.categoryId ?? null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [accountId, setAccountId] = useState(
    entry?.accountId ??
      accounts.find(({ id }) => id === prefill?.refundOf?.accountId)?.id ??
      options.defaultAccountId,
  );
  const [toAccountId, setToAccountId] = useState(
    entry?.toAccountId ??
      accounts.find(({ id }) => id === prefill?.toAccountId)?.id ??
      accounts.find(({ id }) => id !== options.defaultAccountId)?.id ??
      null,
  );
  const [date, setDate] = useState(entry?.date ?? today);
  const [pickedTime, setPickedTime] = useState(entry?.time);
  const [isSplit, setIsSplit] = useState(Boolean(entry?.splitMode));
  const [mode, setMode] = useState<SplitModeName>(entry?.splitMode ?? "EQUAL");
  const [paidById, setPaidById] = useState(entry?.paidById ?? null);
  const [selected, setSelected] = useState<string[]>(
    entry?.splitMode
      ? entry.participants.map(({ personId }) => personId ?? SPLIT_ME)
      : [SPLIT_ME],
  );
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      (entry?.participants ?? []).map(({ personId, value }) => [
        personId ?? SPLIT_ME,
        toMoneyInput(value),
      ]),
    ),
  );
  const [repeat, setRepeat] = useState<RepeatState>({
    period: recurring?.period ?? (isRecurring ? "MONTHLY" : null),
    endsOn: recurring?.endsOn ?? null,
    isAutomatic: recurring?.isAutomatic ?? true,
    remindDays: recurring?.remindDays ?? null,
  });
  const [key] = useState(() => crypto.randomUUID());
  const [isRecord, setIsRecord] = useState(entry?.isRecord ?? false);
  const [attachments, setAttachments] = useState(entry?.attachments ?? []);
  const [tags, setTags] = useState(entry?.tags ?? []);
  const [refundOf, setRefundOf] = useState(
    entry?.refundOf ?? prefill?.refundOf ?? null,
  );
  const [description, setDescription] = useState(entry?.description ?? "");

  const amount = parseMoney(amountText) ?? 0;
  const isExpense = type === "EXPENSE";
  const isTransfer = type === "TRANSFER";
  const usesSplit = isExpense && isSplit;
  const visibleCategories = categories.filter(
    (category) => category.type === type,
  );
  const category = visibleCategories.find(({ id }) => id === categoryId);
  const paidByOther = usesSplit && paidById !== null;
  const yesterday = addDays(today, -1);
  const time =
    pickedTime === undefined ? (date === today ? now : null) : pickedTime;

  function changeAmount(value: string) {
    setAmountText(value);

    if (mode === "EXACT") {
      setValues(getEvenValues(parseMoney(value) ?? 0, mode, selected));
    }
  }

  function undoDelete(id: string) {
    run(
      () => undoDeleteAction(id),
      () => toast.success("Entry restored"),
    );
  }

  function leave() {
    if (entry || isRecurring) {
      router.back();
    } else {
      router.replace(APP_ROUTES.home);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!amount) {
      toast.error("Enter an amount.");
      return;
    }

    let alerts: string[] = [];
    let isKept = false;

    run(
      async () => {
        const input = {
          type,
          title,
          description,
          amount,
          date,
          time,
          isRecord,
          accountId,
          toAccountId,
          categoryId: category?.id ?? null,
          paidById: usesSplit ? paidById : null,
          splitMode: usesSplit ? mode : null,
          participants: usesSplit
            ? selected.map((id) => ({
                personId: id === SPLIT_ME ? null : id,
                value: parseMoney(values[id] ?? "") ?? 0,
              }))
            : [],
          tags,
          refundOfId: type === "INCOME" ? (refundOf?.id ?? null) : null,
          attachments: attachments.map(({ id, kind }) => ({ id, kind })),
        };

        if (repeat.period) {
          return saveRecurringAction(recurring?.id ?? null, {
            ...input,
            ...repeat,
            startsOn: date,
          });
        }

        if (entry) {
          return saveEntryAction(entry.id, input);
        }

        const keep = async () => {
          const owner = userId ?? (await getOfflineOptions())?.userId;

          if (!owner || attachments.length) {
            return {
              ok: false as const,
              error: "You're offline. Connect to save this.",
            };
          }

          await keepEntry({
            key,
            userId: owner,
            input: { ...input, title: title || category?.name || "" },
            savedAt: new Date().toISOString(),
          });
          isKept = true;
          return { ok: true as const };
        };

        if (onKept || !navigator.onLine) {
          return keep();
        }

        let result;

        try {
          result = await saveEntryAction(null, input, key);
        } catch (error) {
          if (isConnectionError(error)) {
            return keep();
          }

          throw error;
        }

        if (result.ok) {
          alerts = result.alerts;
        }

        return result;
      },
      () => {
        if (isKept) {
          toast.success(
            <MoneyText text={`${formatMoney(amount)} saved on this device`} />,
            {
              description: "It's added when you're back online.",
            },
          );

          if (onKept) {
            onKept();
          } else {
            window.location.href = APP_ROUTES.home;
          }

          return;
        }

        toast.success(<MoneyText text={`${formatMoney(amount)} saved`} />);
        alerts.forEach((alert) => toast.warning(<MoneyText text={alert} />));
        leave();
      },
    );
  }

  const accountOptions = accounts.map(({ id, name, lastFour }) => ({
    value: id,
    label: lastFour ? `${name} •• ${lastFour}` : name,
  }));

  return (
    <>
      <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
        <PageHeader
          title={
            isRecurring
              ? recurring
                ? "Edit recurring"
                : "Add recurring"
              : entry
                ? "Edit"
                : "Add"
          }
          action={
            onKept ? null : (
              <PlainButton
                aria-label="Close"
                onClick={leave}
                className="-mr-2 flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
              >
                <Icon name="close" />
              </PlainButton>
            )
          }
        />
        <Segmented
          label="Type"
          value={type}
          options={ENTRY_TYPES}
          onChange={setType}
        />

        <label className="flex items-center justify-center gap-1 py-4 text-5xl font-semibold tracking-tight">
          <span className="sr-only">Amount</span>
          <span
            aria-hidden="true"
            className={amountText ? "text-foreground" : "text-subtle"}
          >
            {APP_CURRENCY_SYMBOL}
          </span>
          <BaseInput
            value={amountText}
            onChange={(event) => changeAmount(event.target.value)}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            autoFocus={!entry}
            required
            className="field-sizing-content max-w-[75%] min-w-[1ch] bg-transparent tabular-nums outline-none placeholder:text-subtle"
          />
        </label>

        <Input
          aria-label="Title"
          placeholder={
            isTransfer ? "Title (optional)" : "What was it for? (optional)"
          }
          value={title}
          maxLength={ENTRY_LIMITS.title}
          onChange={(event) => setTitle(event.target.value)}
        />

        {isTransfer ? null : (
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-[13px] font-medium text-secondary md:hidden">
              Category
              {onKept ? null : (
                <Link
                  href={APP_ROUTES.categories}
                  className="flex min-h-9 items-center underline underline-offset-4"
                >
                  Manage
                </Link>
              )}
            </div>
            <div
              role="group"
              aria-label="Category"
              className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1"
            >
              {visibleCategories.map((option) => (
                <Toggle
                  key={option.id}
                  pressed={option.id === categoryId}
                  onPressedChange={() =>
                    setCategoryId(option.id === categoryId ? null : option.id)
                  }
                  className={joinClassNames(
                    "grid min-w-0 justify-items-center gap-1.5 rounded-xl px-1 py-2 text-xs font-medium transition-colors",
                    option.id === categoryId
                      ? "bg-muted text-foreground ring-2 ring-foreground"
                      : "text-secondary hover:bg-muted",
                  )}
                >
                  <IconTile name={option.icon} tone={option.tone} />
                  <span className="w-full truncate text-center">
                    {option.name}
                  </span>
                </Toggle>
              ))}
              {onKept ? null : (
                <PlainButton
                  aria-label="New category"
                  onClick={() => setIsAddingCategory(true)}
                  className="grid min-w-0 content-start justify-items-center gap-1.5 rounded-xl px-1 py-2 text-xs font-medium text-secondary transition-colors hover:bg-muted"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl border border-dashed">
                    <Icon name="plus" />
                  </span>
                  New
                </PlainButton>
              )}
            </div>
          </div>
        )}

        {type === "INCOME" && !repeat.period && !onKept ? (
          <RefundPicker
            value={refundOf}
            refundId={entry?.id ?? null}
            onChange={(target) => {
              setRefundOf(target);

              if (target && !amountText) {
                setAmountText(toMoneyInput(target.left));
              }
            }}
          />
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {paidByOther ? null : (
            <Field
              label={
                isTransfer ? "From" : isExpense ? "Paid from" : "Received in"
              }
            >
              <Select
                value={accountId ?? ""}
                options={accountOptions}
                onChange={setAccountId}
                required
              />
            </Field>
          )}
          {isTransfer ? (
            <Field
              label="To"
              hint={
                accounts.find(({ id }) => id === toAccountId)?.type ===
                "CREDIT_CARD"
                  ? `Pays off your ${ACCOUNT_TYPES.CREDIT_CARD.label.toLowerCase()}`
                  : undefined
              }
            >
              <Select
                value={toAccountId ?? ""}
                options={accountOptions}
                onChange={setToAccountId}
                required
              />
            </Field>
          ) : null}
          <div className="grid gap-1.5">
            <div
              className={
                repeat.period
                  ? "grid"
                  : "grid grid-cols-[minmax(0,1fr)_minmax(0,10.5rem)] gap-2"
              }
            >
              <DatePicker
                label={repeat.period ? "Starts on" : "Date"}
                value={date}
                onChange={setDate}
              />
              {repeat.period ? null : (
                <TimePicker
                  label="Time"
                  value={time}
                  onChange={setPickedTime}
                />
              )}
            </div>
            <div className="flex gap-2">
              <Chip isSelected={date === today} onClick={() => setDate(today)}>
                Today
              </Chip>
              <Chip
                isSelected={date === yesterday}
                onClick={() => setDate(yesterday)}
              >
                Yesterday
              </Chip>
            </div>
          </div>
        </div>

        {(entry && !recurring) || onKept ? null : (
          <RepeatFields
            value={repeat}
            startsOn={date}
            isRequired={isRecurring}
            onChange={setRepeat}
          />
        )}

        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span>
            <span className="block text-[15px] font-medium">Just a record</span>
            <span className="block text-[13px] text-subtle">
              Shows in Activity only. Not in balances, budgets, analytics or
              what people owe.
            </span>
          </span>
          <Switch isOn={isRecord} onChange={setIsRecord} />
        </label>

        {isExpense ? (
          <Card>
            <label className="flex min-h-7 cursor-pointer items-center gap-3">
              <Icon name="people" />
              <span className="flex-1 text-[15px] font-medium">
                Split with people
              </span>
              <Switch isOn={isSplit} onChange={setIsSplit} />
            </label>
            {isSplit ? (
              <div className="mt-4">
                <SplitEditor
                  amount={amount}
                  people={people}
                  paidById={paidById}
                  mode={mode}
                  selected={selected}
                  values={values}
                  onPaidByChange={setPaidById}
                  onModeChange={setMode}
                  onSelectedChange={setSelected}
                  onValuesChange={setValues}
                />
              </div>
            ) : null}
          </Card>
        ) : null}

        {entry && !recurring && isExpense && entry.type === "EXPENSE" ? (
          <RefundList entry={entry} />
        ) : null}

        <Collapsible.Root
          className="rounded-2xl border bg-surface"
          defaultOpen={Boolean(
            entry?.tags.length ||
              entry?.description ||
              entry?.attachments.length,
          )}
        >
          <Collapsible.Trigger className="group flex min-h-13 w-full items-center justify-between px-4 text-[15px] font-medium">
            {options.canAddAttachments && !isRecurring
              ? "Attachments, tags and note"
              : "Tags and note"}
            <Icon
              name="next"
              className="size-4 text-subtle transition-transform group-data-panel-open:rotate-90"
            />
          </Collapsible.Trigger>
          <Collapsible.Panel
            keepMounted
            className="grid grid-cols-1 gap-4 px-4 pb-4"
          >
            {options.canAddAttachments && !isRecurring ? (
              <AttachmentInput
                attachments={attachments}
                onChange={setAttachments}
              />
            ) : null}
            <TagInput tags={allTags} value={tags} onChange={setTags} />
            <Field label="Note">
              <Textarea
                rows={3}
                value={description}
                maxLength={ENTRY_LIMITS.description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
          </Collapsible.Panel>
        </Collapsible.Root>

        <div className="sticky bottom-0 -mx-4 grid gap-1 bg-background px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:mx-0 md:px-0">
          <Button type="submit" isPending={isPending} className="min-h-12">
            Save
          </Button>
          {entry && !recurring ? (
            <Button
              variant="danger"
              disabled={isPending}
              onClick={() =>
                run(
                  () => removeEntryAction(entry.id),
                  () => {
                    toast.success("Entry deleted", {
                      action: {
                        label: "Undo",
                        onClick: () => undoDelete(entry.id),
                      },
                    });
                    leave();
                  },
                  entry.refunds.length
                    ? "Delete this entry? Its refunds stay and count as income."
                    : "Delete this entry?",
                )
              }
            >
              Delete
            </Button>
          ) : null}
        </div>
        {recurring ? <RecurringActions recurring={recurring} /> : null}
        {entry ? <HistoryLink itemId={entry.id} /> : null}
        <ConfirmDialog {...confirmation} />
      </Form>
      {type === "TRANSFER" ? null : (
        <Sheet
          title="New category"
          isOpen={isAddingCategory}
          onClose={() => setIsAddingCategory(false)}
        >
          <CategoryForm
            category={null}
            type={type}
            onSaved={setCategoryId}
            onDone={() => setIsAddingCategory(false)}
          />
        </Sheet>
      )}
    </>
  );
}
