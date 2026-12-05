import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { CollectionsLab } from "./CollectionsLab";

function NavigationProbe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <output aria-label="URL atual">{pathname}{search}</output>
      <button onClick={() => navigate(-1)} type="button">Voltar no histórico</button>
      <button onClick={() => navigate(1)} type="button">Avançar no histórico</button>
    </>
  );
}

function renderLab(props: React.ComponentProps<typeof CollectionsLab> = {}) {
  return render(
    <MemoryRouter initialEntries={["/patterns/collections"]}>
      <CollectionsLab {...props} />
      <NavigationProbe />
    </MemoryRouter>
  );
}

describe("laboratório de coleções", () => {
  it("usa o total e a página do adapter, mantém uma busca e preserva a linha no refresh", async () => {
    const user = userEvent.setup();
    let finishRefresh: (() => void) | undefined;
    const simulateRefresh = vi.fn(() => new Promise<void>((resolve) => { finishRefresh = resolve; }));
    renderLab({ simulateRefresh });

    const table = screen.getByRole("table", { name: "Registros por página" });
    expect(screen.getByText("18 registros encontrados")).toBeVisible();
    expect(screen.getAllByRole("searchbox")).toHaveLength(1);
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    expect(within(table).getByRole("row", { name: /Matriz de leitura/ })).toBeVisible();

    await user.click(screen.getByRole("button", { name: /pr[óo]xima p[áa]gina/i }));
    expect(screen.getByLabelText("URL atual")).toHaveTextContent("?page=2");
    expect(screen.getByText("18 registros encontrados")).toBeVisible();
    const row = within(table).getByRole("row", { name: /Seleção de cenas/ });
    expect(row).toBeVisible();
    expect(within(table).queryByRole("row", { name: /Matriz de leitura/ })).not.toBeInTheDocument();

    const refresh = screen.getByRole("button", { name: "Atualizar registros" });
    await user.click(refresh);
    expect(await screen.findByText("Atualizando registros…")).toBeVisible();
    expect(refresh).toHaveFocus();
    expect(refresh).toHaveAttribute("aria-disabled", "true");
    await user.click(refresh);
    expect(simulateRefresh).toHaveBeenCalledTimes(1);
    expect(within(table).getByRole("row", { name: /Seleção de cenas/ })).toBe(row);
    expect(screen.getByText("18 registros encontrados")).toBeVisible();
    await act(async () => { finishRefresh?.(); });
    expect(screen.queryByText("Atualizando registros…")).not.toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /Seleção de cenas/ })).toBe(row);
  });

  it("busca pelo índice, restaura filtros e seleção de view pelo histórico e mantém a rota", async () => {
    const user = userEvent.setup();
    renderLab();

    const searchbox = screen.getByRole("searchbox", { name: "Buscar registros" });
    const url = screen.getByLabelText("URL atual");
    await user.type(searchbox, "briefing");
    expect(url).toHaveTextContent(/^\/patterns\/collections$/);
    await user.keyboard("{Enter}");
    expect(url).toHaveTextContent("/patterns/collections?q=briefing");
    expect(screen.getByText("1 registro encontrado")).toBeVisible();
    expect(screen.getByRole("row", { name: /Revisão do roteiro/ })).toBeVisible();

    await user.click(screen.getByRole("button", { name: /Filtros dos registros/ }));
    const status = screen.getByRole("combobox", { name: "Status dos registros" });
    await user.selectOptions(status, "active");
    expect(url).toHaveTextContent("q=briefing&status=active");
    expect(screen.getByText("0 registros encontrados")).toBeVisible();
    expect(screen.queryByRole("row", { name: /Revisão do roteiro/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Voltar no histórico" }));
    expect(status).toHaveValue("all");
    expect(searchbox).toHaveValue("briefing");
    expect(screen.getByRole("row", { name: /Revisão do roteiro/ })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Avançar no histórico" }));
    expect(status).toHaveValue("active");
    expect(screen.getByText("0 registros encontrados")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Voltar no histórico" }));
    await user.click(screen.getByRole("button", { name: "Cartões" }));
    expect(url).toHaveTextContent("q=briefing&view=cards");
    expect(screen.getByRole("heading", { name: "Revisão do roteiro" })).toBeVisible();
    expect(screen.queryByRole("table", { name: "Registros por página" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Voltar no histórico" }));
    expect(screen.getByRole("table", { name: "Registros por página" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Voltar no histórico" }));
    expect(searchbox).toHaveValue("");
    expect(screen.getByText("18 registros encontrados")).toBeVisible();
  });

  it("retorna à primeira página ao filtrar uma página avançada ou mudar o tamanho", async () => {
    const user = userEvent.setup();
    renderLab();

    await user.click(screen.getByRole("button", { name: /pr[óo]xima p[áa]gina/i }));
    expect(screen.getByLabelText("URL atual")).toHaveTextContent("?page=2");
    await user.click(screen.getByRole("button", { name: /Filtros dos registros/ }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Status dos registros" }), "active");
    expect(screen.getByLabelText("URL atual")).toHaveTextContent("/patterns/collections?status=active");
    expect(screen.getByRole("row", { name: /Matriz de leitura/ })).toBeVisible();

    await user.click(screen.getByRole("button", { name: /pr[óo]xima p[áa]gina/i }));
    const pageSize = screen.getByRole("combobox", { name: /linhas por p[áa]gina/i });
    await user.selectOptions(pageSize, "10");
    expect(screen.getByLabelText("URL atual")).toHaveTextContent("?status=active&size=10");
    expect(screen.getByRole("row", { name: /Matriz de leitura/ })).toBeVisible();

    const table = screen.getByRole("table", { name: "Registros por página" });
    await user.click(within(table).getByRole("button", { name: "Registro" }));
    expect(screen.getByLabelText("URL atual")).toHaveTextContent("sort=title.asc");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Arquivo de amostra 01");
  });

  it("demonstra caixa em carregamento, vazia, com erro e resposta pendente", async () => {
    const user = userEvent.setup();
    renderLab();

    const inbox = within(screen.getByRole("region", { name: "Caixa de entrada de amostra" }));
    const scenario = inbox.getByRole("combobox", { name: "Estado da caixa de entrada" });
    await user.selectOptions(scenario, "loading");
    expect(inbox.getByText("Carregando conversas de amostra")).toBeVisible();
    await user.selectOptions(scenario, "empty");
    expect(inbox.getByRole("heading", { name: "Nenhuma conversa de amostra" })).toBeVisible();
    await user.selectOptions(scenario, "error");
    expect(inbox.getByRole("alert")).toHaveTextContent("Falha simulada ao listar conversas.");
    await user.click(inbox.getByRole("button", { name: "Voltar ao estado disponível" }));

    await user.click(inbox.getByRole("button", { name: "Caderno de amostras" }));
    const thread = within(inbox.getByRole("region", { name: "Caderno de amostras" }));
    const composer = thread.getByRole("textbox", { name: "Resposta de amostra" });
    await user.type(composer, "Vou revisar o material.");
    await user.click(thread.getByRole("button", { name: "Simular resposta" }));
    expect(await thread.findByText("Preparando resposta de amostra…")).toBeVisible();
    expect(composer).toBeDisabled();

    const history = within(thread.getByRole("list", { name: "Histórico da conversa de amostra" }));
    expect(await history.findByText("Vou revisar o material.", {}, { timeout: 2000 })).toBeVisible();
    expect(thread.getByText("Resposta simulada nesta conversa.")).toBeVisible();
    expect(composer).toHaveValue("");
  });

  it("preserva rascunhos por conversa e entrega a resposta local ao tópico original", async () => {
    const user = userEvent.setup();
    renderLab();
    const inbox = within(screen.getByRole("region", { name: "Caixa de entrada de amostra" }));

    const review = within(inbox.getByRole("region", { name: "Sessão de revisão" }));
    await user.type(review.getByRole("textbox", { name: "Resposta de amostra" }), "Comentário da revisão.");
    await user.click(review.getByRole("button", { name: "Simular resposta" }));
    expect(await review.findByText("Preparando resposta de amostra…")).toBeVisible();

    await user.click(inbox.getByRole("button", { name: "Caderno de amostras" }));
    const samples = within(inbox.getByRole("region", { name: "Caderno de amostras" }));
    const samplesDraft = samples.getByRole("textbox", { name: "Resposta de amostra" });
    expect(samplesDraft).toHaveValue("");
    await user.type(samplesDraft, "Rascunho do caderno.");

    await user.click(inbox.getByRole("button", { name: "Sessão de revisão" }));
    const originalThread = within(inbox.getByRole("region", { name: "Sessão de revisão" }));
    const originalHistory = within(originalThread.getByRole("list", { name: "Histórico da conversa de amostra" }));
    expect(await originalHistory.findByText("Comentário da revisão.", {}, { timeout: 2000 })).toBeVisible();

    await user.click(inbox.getByRole("button", { name: "Caderno de amostras" }));
    const otherThread = within(inbox.getByRole("region", { name: "Caderno de amostras" }));
    expect(otherThread.getByRole("textbox", { name: "Resposta de amostra" })).toHaveValue("Rascunho do caderno.");
    expect(otherThread.queryByText("Comentário da revisão.")).not.toBeInTheDocument();
  });
});
