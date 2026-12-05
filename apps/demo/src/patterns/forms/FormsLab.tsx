import { useEffect, useId, useRef, useState, type Ref } from "react";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Field,
  Input,
  PasswordInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SubmitBar,
  ThemeScope,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "uiux-base";
import { z } from "zod";

const draftSchema = z.object({
  name: z.string().trim().min(1, "Informe um nome para a amostra."),
  password: z.string().min(1, "Informe um valor para experimentar o campo.")
});

type Draft = z.infer<typeof draftSchema>;
type Submission = "idle" | "pending" | "saved" | "cancelled" | "discarded" | "failed";

const statusCopy: Record<Submission, string> = {
  idle: "",
  pending: "Executando a simulação…",
  saved: "Simulação concluída.",
  cancelled: "Simulação interrompida. Campos preservados.",
  discarded: "Rascunho descartado.",
  failed: "A simulação falhou. Revise os campos e tente novamente."
};

const resolveDraft: Resolver<Draft> = (values) => {
  const result = draftSchema.safeParse(values);
  if (result.success) return { values: result.data, errors: {} };

  const errors: FieldErrors<Draft> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "name" || field === "password") {
      errors[field] = { type: issue.code, message: issue.message };
    }
  }
  return { values: {}, errors };
};

function simulateLocalSave(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, 800);
    if (signal.aborted) finish();
    else signal.addEventListener("abort", finish, { once: true });
  });
}

export type FormsLabProps = {
  simulateSave?: (signal: AbortSignal) => Promise<void>;
};

function SampleForm({
  formRef,
  simulateSave
}: {
  formRef: Ref<HTMLFormElement>;
  simulateSave: NonNullable<FormsLabProps["simulateSave"]>;
}) {
  const headingId = useId();
  const activeSave = useRef<AbortController | null>(null);
  const [submission, setSubmission] = useState<Submission>("idle");
  const pending = submission === "pending";
  const { handleSubmit, register, reset, resetField, formState: { errors } } = useForm<Draft>({
    defaultValues: { name: "", password: "" },
    resolver: resolveDraft
  });

  useEffect(() => () => {
    const controller = activeSave.current;
    activeSave.current = null;
    controller?.abort();
  }, []);

  async function saveSample() {
    if (activeSave.current) return;

    const controller = new AbortController();
    activeSave.current = controller;
    setSubmission("pending");

    try {
      await simulateSave(controller.signal);
      if (activeSave.current !== controller) return;
      resetField("password");
      setSubmission("saved");
    } catch {
      if (activeSave.current === controller) setSubmission("failed");
    } finally {
      if (activeSave.current === controller) activeSave.current = null;
    }
  }

  function cancelOrDiscard() {
    const controller = activeSave.current;
    if (controller) {
      activeSave.current = null;
      controller.abort();
      setSubmission("cancelled");
      return;
    }

    reset();
    setSubmission("discarded");
  }

  return (
    <Card aria-labelledby={headingId} as="section">
      <CardHeader>
        <CardTitle id={headingId}>Formulário de amostra</CardTitle>
        <CardDescription>Simulação local com dados fictícios. Ao ligar um serviço, confirme nele o resultado da operação.</CardDescription>
      </CardHeader>
      <form
        aria-busy={pending || undefined}
        aria-labelledby={headingId}
        className="grid min-w-0 gap-4"
        noValidate
        onSubmit={(event) => { void handleSubmit(saveSample)(event); }}
        ref={formRef}
        tabIndex={-1}
      >
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <Field
            description="Use um nome fictício."
            disabled={pending}
            error={errors.name?.message}
            label="Nome do registro"
            pending={pending}
            pendingMessage="Aguardando a simulação."
            renderControl={(getControlProps) => (
              <Input autoComplete="off" {...register("name")} {...getControlProps()} />
            )}
            required
          />
          <Field
            description="Use apenas um valor de teste."
            disabled={pending}
            error={errors.password?.message}
            label="Senha de amostra"
            renderControl={(getControlProps) => (
              <PasswordInput
                autoComplete="new-password"
                hideLabel="Ocultar senha de amostra"
                showLabel="Mostrar senha de amostra"
                {...register("password")}
                {...getControlProps()}
              />
            )}
            required
          />
        </div>
        <Field
          disabled
          label="Origem"
          renderControl={(getControlProps) => <Input readOnly value="Amostra local" {...getControlProps()} />}
        />
        <SubmitBar
          cancelLabel={pending ? "Interromper simulação" : "Descartar rascunho"}
          isSubmitting={pending}
          onCancel={cancelOrDiscard}
          submitLabel="Salvar amostra"
        />
      </form>
      <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-strong)]" role="status">
        {statusCopy[submission]}
      </p>
    </Card>
  );
}

function OverlayExamples({ onReturn }: { onReturn: () => void }) {
  const titleId = useId();
  const fallbackRef = useRef<HTMLButtonElement>(null);
  const [hasTrigger, setHasTrigger] = useState(true);
  const [reviewMarked, setReviewMarked] = useState(false);

  return (
    <Card aria-labelledby={titleId} as="section">
      <CardHeader>
        <CardTitle id={titleId}>Camadas e foco</CardTitle>
        <CardDescription>Abra as camadas pelo teclado e observe o destino do foco ao fechar.</CardDescription>
      </CardHeader>
      <div className="flex min-w-0 flex-wrap gap-2">
        <Button
          onClick={() => { setHasTrigger(true); onReturn(); }}
          ref={fallbackRef}
          variant="outline"
        >
          Voltar ao formulário
        </Button>
        <Dialog>
          {hasTrigger ? (
            <DialogTrigger asChild>
              <Button className="h-auto min-h-11 max-w-40 whitespace-normal py-2 leading-6">Abrir laboratório de overlays</Button>
            </DialogTrigger>
          ) : null}
          <DialogContent getFallbackFocus={() => fallbackRef.current}>
            <DialogHeader>
              <DialogTitle>Laboratório de overlays</DialogTitle>
              <DialogDescription>
                Navegue pelo seletor, abra o menu ou empilhe um segundo diálogo.
              </DialogDescription>
            </DialogHeader>
            <Field
              label="Categoria de amostra"
              renderControl={(getControlProps) => (
                <Select defaultValue="revisao">
                  <SelectTrigger {...getControlProps()}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revisao">Revisão</SelectItem>
                    <SelectItem value="planejamento">Planejamento</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Mais opções do diálogo</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => setReviewMarked(true)}>Revisar seleção</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <TooltipProvider delayDuration={0}>
                <Tooltip>
                  <TooltipTrigger asChild><Button variant="ghost">Ajuda sobre camadas</Button></TooltipTrigger>
                  <TooltipContent>Escape fecha a camada que está no topo.</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {reviewMarked ? <p className="m-0 text-sm" role="status">Revisão marcada nesta sessão.</p> : null}
            <Dialog>
              <DialogTrigger asChild><Button variant="outline">Abrir diálogo interno</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Confirmação de amostra</DialogTitle>
                  <DialogDescription>Fechar esta camada devolve o foco ao diálogo anterior.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild><Button>Fechar confirmação</Button></DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <DialogFooter>
              <Button onClick={() => setHasTrigger(false)} variant="outline">Remover gatilho externo</Button>
              <DialogClose asChild><Button>Fechar laboratório</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}

export function FormsLab({ simulateSave = simulateLocalSave }: FormsLabProps = {}) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <ThemeScope className="grid min-w-0 gap-5" preset="modern">
      <SampleForm formRef={formRef} simulateSave={simulateSave} />
      <OverlayExamples onReturn={() => formRef.current?.focus()} />
    </ThemeScope>
  );
}
