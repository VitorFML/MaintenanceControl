const API_URL =
    "http://brmanempipo01:1880/api/manutencoes";

const DELETE_PASSWORD = "Admin";
let maintenanceList = [];
let selectedMaintenance = null;

const elements = {
    searchInput:
        document.getElementById("searchInput"),

    searchButton:
        document.getElementById("searchButton"),

    newMpButton:
        document.getElementById("newMpButton"),

    maintenanceTableBody:
        document.getElementById("maintenanceTableBody"),

    resultText:
        document.getElementById("resultText"),

    emptyState:
        document.getElementById("emptyState"),

    maintenanceCardSection:
        document.getElementById("maintenanceCardSection"),

    maintenanceCard:
        document.getElementById("maintenanceCard"),

    cardTitle:
        document.getElementById("cardTitle"),

    cardLine:
        document.getElementById("cardLine"),

    cardEquipment:
        document.getElementById("cardEquipment"),

    cardTechnician:
        document.getElementById("cardTechnician"),

    cardSerialModel:
        document.getElementById("cardSerialModel"),

    cardLastMp:
        document.getElementById("cardLastMp"),

    cardLastType:
        document.getElementById("cardLastType"),

    cardNextMp:
        document.getElementById("cardNextMp"),

    cardNextType:
        document.getElementById("cardNextType"),

    completeMpButton:
        document.getElementById("completeMpButton"),

    editMpButton:
        document.getElementById("editMpButton"),

    deleteMpButton:
        document.getElementById("deleteMpButton"),

    closeCardButton:
        document.getElementById("closeCardButton"),

    mpModal:
        document.getElementById("mpModal"),

    mpModalTitle:
        document.getElementById("mpModalTitle"),

    mpForm:
        document.getElementById("mpForm"),

    mpId:
        document.getElementById("mpId"),

    lineInput:
        document.getElementById("lineInput"),

    equipmentInput:
        document.getElementById("equipmentInput"),

    technicianInput:
        document.getElementById("technicianInput"),

    serialInput:
        document.getElementById("serialInput"),

    modelInput:
        document.getElementById("modelInput"),

    typeInput:
        document.getElementById("typeInput"),

    lastDateInput:
        document.getElementById("lastDateInput"),

    nextDateInput:
        document.getElementById("nextDateInput"),

    notesInput:
        document.getElementById("notesInput"),

    completeModal:
        document.getElementById("completeModal"),

    completeForm:
        document.getElementById("completeForm"),

    executionDateInput:
        document.getElementById("executionDateInput"),

    executorInput:
        document.getElementById("executorInput"),

    serviceInput:
        document.getElementById("serviceInput"),

    completeNotesInput:
        document.getElementById("completeNotesInput"),

    historyModal:
        document.getElementById("historyModal"),

    historyModalTitle:
        document.getElementById("historyModalTitle"),

    historyContent:
        document.getElementById("historyContent"),

    deleteModal:
        document.getElementById("deleteModal"),

    confirmDeleteButton:
    document.getElementById("confirmDeleteButton"),

    deletePasswordInput:
        document.getElementById("deletePasswordInput"),

    deletePasswordError:
        document.getElementById("deletePasswordError"),

    loading:
        document.getElementById("loading"),

    toast:
        document.getElementById("toast")
};

async function apiRequest(url, options = {}) {
    const headers = {
        Accept: "application/json",
        ...(options.headers || {})
    };

    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const config = {
        method: options.method || "GET",
        ...options,
        headers
    };

    try {
        const response = await fetch(url, config);

        const contentType =
            response.headers.get("content-type") || "";

        let result;

        if (contentType.includes("application/json")) {
            result = await response.json();
        } else {
            const text = await response.text();

            result = {
                success: response.ok,
                message:
                    text ||
                    "Resposta inválida do servidor."
            };
        }

        if (!response.ok) {
            throw new Error(
                result.message ||
                `Erro HTTP ${response.status}.`
            );
        }

        return result;
    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error(
                "Não foi possível conectar ao servidor Node-RED."
            );
        }

        throw error;
    }
}

/*
 * Carrega a listagem.
 *
 * O cartão não abre automaticamente no carregamento inicial.
 * Ele abre somente quando:
 * - o usuário pesquisar e existir apenas um resultado;
 * - o usuário clicar em Ver;
 * - uma MP for cadastrada ou atualizada;
 * - uma MP aberta for concluída.
 */
async function loadMaintenances(options = {}) {
    const {
        openSingleResult = false,
        preserveCard = false,
        manageLoading = true
    } = options;

    const search =
        elements.searchInput.value.trim();

    if (manageLoading) {
        showLoading(true);
    }

    try {
        const url =
            `${API_URL}?search=${encodeURIComponent(search)}&limit=100`;

        const result =
            await apiRequest(url);

        maintenanceList =
            Array.isArray(result.items)
                ? result.items
                : [];

        renderTable();

        const total =
            Number(result.total ?? maintenanceList.length);

        elements.resultText.textContent =
            `${total} registro(s) encontrado(s)`;

        if (openSingleResult) {
            if (maintenanceList.length === 1) {
                showMaintenanceCard(
                    maintenanceList[0],
                    true
                );
            } else {
                closeMaintenanceCard();
            }
        } else if (!preserveCard) {
            closeMaintenanceCard();
        }

        return maintenanceList;
    } catch (error) {
        maintenanceList = [];

        renderTable();

        elements.resultText.textContent =
            "Não foi possível carregar as MPs.";

        if (!preserveCard) {
            closeMaintenanceCard();
        }

        showToast(
            error.message,
            "error"
        );

        return [];
    } finally {
        if (manageLoading) {
            showLoading(false);
        }
    }
}

function renderTable() {
    elements.maintenanceTableBody.innerHTML = "";

    const hasRecords =
        maintenanceList.length > 0;

    elements.emptyState.classList.toggle(
        "hidden",
        hasRecords
    );

    if (!hasRecords) {
        return;
    }

    for (const maintenance of maintenanceList) {
        const row =
            document.createElement("tr");

        const cardClass =
            getMiniCardClass(
                maintenance.status_mp
            );

        row.innerHTML = `
            <td>
                <div
                    class="mini-maintenance-card ${cardClass}"
                    data-action="view"
                    data-id="${maintenance.id}"
                    title="Clique para visualizar o cartão"
                >
                    <div class="mini-card-row">
                        <span>LINHA:</span>

                        <strong>
                            ${escapeHtml(
                                maintenance.linha || "-"
                            )}
                        </strong>
                    </div>

                    <div class="mini-card-row">
                        <span>SERIAL/MOD:</span>

                        <strong>
                            ${escapeHtml(
                                `${maintenance.numero_serial || "-"} / ${maintenance.modelo || "-"}`
                            )}
                        </strong>
                    </div>

                    <div class="mini-card-row">
                        <span>PRÓX. MP:</span>

                        <strong>
                            ${escapeHtml(
                                maintenance.proxima_mp_semana ||
                                formatDate(
                                    maintenance.data_proxima_mp
                                )
                            )}
                        </strong>
                    </div>
                </div>
            </td>

            <td>
                ${escapeHtml(
                    maintenance.equipamento || "-"
                )}
            </td>

            <td>
                ${escapeHtml(
                    maintenance.tecnico || "-"
                )}
            </td>

            <td>
                ${formatDate(
                    maintenance.data_proxima_mp
                )}
            </td>

            <td>
                <span class="status ${getStatusClass(
                    maintenance.status_mp
                )}">
                    ${formatStatus(
                        maintenance.status_mp
                    )}
                </span>
            </td>

            <td>
                <div class="table-actions">
                    <button
                        class="action-button"
                        type="button"
                        data-action="view"
                        data-id="${maintenance.id}"
                    >
                        Ver
                    </button>

                    <button
                        class="action-button action-button-history"
                        type="button"
                        data-action="history"
                        data-id="${maintenance.id}"
                    >
                        Histórico
                    </button>

                    <button
                        class="action-button"
                        type="button"
                        data-action="edit"
                        data-id="${maintenance.id}"
                    >
                        Editar
                    </button>

                    <button
                        class="action-button action-button-danger"
                        type="button"
                        data-action="delete"
                        data-id="${maintenance.id}"
                    >
                        Remover
                    </button>
                </div>
            </td>
        `;

        elements.maintenanceTableBody.appendChild(row);
    }
}

async function openMaintenanceCardById(
    maintenanceId,
    scroll = true,
    manageLoading = true
) {
    if (manageLoading) {
        showLoading(true);
    }

    try {
        const result =
            await apiRequest(
                `${API_URL}/${maintenanceId}`
            );

        if (!result.data) {
            throw new Error(
                "MP não encontrada."
            );
        }

        showMaintenanceCard(
            result.data,
            scroll
        );

        return result.data;
    } catch (error) {
        showToast(
            error.message,
            "error"
        );

        return null;
    } finally {
        if (manageLoading) {
            showLoading(false);
        }
    }
}

function showMaintenanceCard(
    maintenance,
    scroll = true
) {
    selectedMaintenance = maintenance;

    elements.cardTitle.textContent =
        maintenance.equipamento ||
        "Manutenção preventiva";

    elements.cardLine.textContent =
        maintenance.linha || "-";

    elements.cardEquipment.textContent =
        maintenance.equipamento || "-";

    elements.cardTechnician.textContent =
        maintenance.tecnico || "-";

    elements.cardSerialModel.textContent =
        `${maintenance.numero_serial || "-"} / ${maintenance.modelo || "-"}`;

    elements.cardLastMp.textContent =
        maintenance.ultima_mp_semana ||
        formatDate(
            maintenance.data_ultima_mp
        );

    elements.cardLastType.textContent =
        maintenance.tipo_mp || "-";

    elements.cardNextMp.textContent =
        maintenance.proxima_mp_semana ||
        formatDate(
            maintenance.data_proxima_mp
        );

    elements.cardNextType.textContent =
        maintenance.tipo_mp || "-";

    updateMainCardColor(
        maintenance.status_mp
    );

    elements.maintenanceCardSection.classList.remove(
        "hidden"
    );

    if (scroll) {
        elements.maintenanceCardSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function updateMainCardColor(status) {
    elements.maintenanceCard.classList.remove(
        "maintenance-card-programada",
        "maintenance-card-proxima",
        "maintenance-card-vence-hoje",
        "maintenance-card-atrasada",
        "maintenance-card-inativa"
    );

    const className = {
        PROGRAMADA:
            "maintenance-card-programada",

        PROXIMA:
            "maintenance-card-proxima",

        VENCE_HOJE:
            "maintenance-card-vence-hoje",

        ATRASADA:
            "maintenance-card-atrasada",

        INATIVA:
            "maintenance-card-inativa"
    }[status] || "maintenance-card-programada";

    elements.maintenanceCard.classList.add(
        className
    );
}

function closeMaintenanceCard() {
    selectedMaintenance = null;

    elements.maintenanceCardSection.classList.add(
        "hidden"
    );
}

function openNewMpModal() {
    elements.mpForm.reset();

    elements.mpId.value = "";

    elements.mpModalTitle.textContent =
        "Nova MP";

    elements.typeInput.value =
        "M";

    openModal(
        elements.mpModal
    );
}

function openEditMpModal(maintenance) {
    selectedMaintenance =
        maintenance;

    elements.mpModalTitle.textContent =
        "Editar MP";

    elements.mpId.value =
        maintenance.id;

    elements.lineInput.value =
        maintenance.linha || "";

    elements.equipmentInput.value =
        maintenance.equipamento || "";

    elements.technicianInput.value =
        maintenance.tecnico || "";

    elements.serialInput.value =
        maintenance.numero_serial || "";

    elements.modelInput.value =
        maintenance.modelo || "";

    elements.typeInput.value =
        maintenance.tipo_mp || "M";

    elements.lastDateInput.value =
        normalizeDateInput(
            maintenance.data_ultima_mp
        );

    elements.nextDateInput.value =
        normalizeDateInput(
            maintenance.data_proxima_mp
        );

    elements.notesInput.value =
        maintenance.observacoes || "";

    openModal(
        elements.mpModal
    );
}

async function saveMaintenance(event) {
    event.preventDefault();

    const id =
        elements.mpId.value.trim();

    const body = {
        linha:
            elements.lineInput.value.trim(),

        equipamento:
            elements.equipmentInput.value.trim(),

        tecnico:
            elements.technicianInput.value.trim(),

        numero_serial:
            elements.serialInput.value
                .trim()
                .toUpperCase(),

        modelo:
            elements.modelInput.value
                .trim()
                .toUpperCase(),

        tipo_mp:
            elements.typeInput.value,

        data_ultima_mp:
            elements.lastDateInput.value || null,

        data_proxima_mp:
            elements.nextDateInput.value,

        observacoes:
            elements.notesInput.value.trim() || null
    };

    if (
        body.data_ultima_mp &&
        body.data_proxima_mp <
        body.data_ultima_mp
    ) {
        showToast(
            "A próxima MP não pode ser anterior à última MP.",
            "error"
        );

        return;
    }

    showLoading(true);

    try {
        const result =
            await apiRequest(
                id
                    ? `${API_URL}/${id}`
                    : API_URL,
                {
                    method:
                        id ? "PUT" : "POST",

                    body:
                        JSON.stringify(body)
                }
            );

        const savedId =
            Number(
                result.data?.id || id
            );

        closeModal(
            elements.mpModal
        );

        await loadMaintenances({
            preserveCard: true,
            manageLoading: false
        });

        /*
         * Busca novamente no backend.
         * Isso garante que o cartão seja atualizado
         * imediatamente depois de editar.
         */
        if (savedId) {
            await openMaintenanceCardById(
                savedId,
                true,
                false
            );
        }

        showToast(
            result.message ||
            "MP salva com sucesso.",
            "success"
        );
    } catch (error) {
        showToast(
            error.message,
            "error"
        );
    } finally {
        showLoading(false);
    }
}

function openCompleteModal() {
    if (!selectedMaintenance) {
        showToast(
            "Abra uma MP primeiro.",
            "error"
        );

        return;
    }

    elements.completeForm.reset();

    elements.executionDateInput.value =
        getTodayDate();

    elements.executorInput.value =
        selectedMaintenance.tecnico || "";

    openModal(
        elements.completeModal
    );
}

async function completeMaintenance(event) {
    event.preventDefault();

    if (!selectedMaintenance) {
        return;
    }

    const maintenanceId =
        selectedMaintenance.id;

    const body = {
        data_execucao:
            elements.executionDateInput.value,

        tecnico_executor:
            elements.executorInput.value.trim(),

        servico_realizado:
            elements.serviceInput.value.trim() || null,

        observacoes:
            elements.completeNotesInput.value.trim() || null
    };

    showLoading(true);

    try {
        const result =
            await apiRequest(
                `${API_URL}/${maintenanceId}/concluir`,
                {
                    method: "POST",
                    body: JSON.stringify(body)
                }
            );

        closeModal(
            elements.completeModal
        );

        await loadMaintenances({
            preserveCard: true,
            manageLoading: false
        });

        /*
         * Busca o cartão novamente após concluir.
         * Última MP, próxima MP, técnico e status
         * são atualizados automaticamente.
         */
        await openMaintenanceCardById(
            maintenanceId,
            true,
            false
        );

        showToast(
            result.message ||
            "MP concluída com sucesso.",
            "success"
        );
    } catch (error) {
        showToast(
            error.message,
            "error"
        );
    } finally {
        showLoading(false);
    }
}

async function openHistoryModal(maintenance) {
    elements.historyModalTitle.textContent =
        `${maintenance.numero_serial || ""} / ${maintenance.modelo || ""}`;

    elements.historyContent.innerHTML = `
        <div class="history-empty">
            Carregando histórico...
        </div>
    `;

    openModal(
        elements.historyModal
    );

    try {
        const result =
            await apiRequest(
                `${API_URL}/${maintenance.id}/historico`
            );

        renderHistory(
            Array.isArray(result.items)
                ? result.items
                : []
        );
    } catch (error) {
        elements.historyContent.innerHTML = `
            <div class="history-empty">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
}

function renderHistory(historyItems) {
    elements.historyContent.innerHTML = "";

    if (!historyItems.length) {
        elements.historyContent.innerHTML = `
            <div class="history-empty">
                Nenhuma manutenção foi registrada para esta MP.
            </div>
        `;

        return;
    }

    for (const item of historyItems) {
        const historyElement =
            document.createElement("article");

        historyElement.className =
            "history-item";

        historyElement.innerHTML = `
            <div class="history-item-header">
                <strong>
                    ${formatDate(item.data_execucao)}
                </strong>

                <span class="history-type">
                    ${escapeHtml(item.tipo_mp || "-")}
                </span>
            </div>

            <div class="history-details">
                <div class="history-field">
                    <span>Técnico executor</span>

                    <strong>
                        ${escapeHtml(
                            item.tecnico_executor || "-"
                        )}
                    </strong>
                </div>

                <div class="history-field">
                    <span>Nova próxima MP</span>

                    <strong>
                        ${formatDate(
                            item.nova_data_proxima_mp
                        )}
                    </strong>
                </div>

                <div class="history-field history-field-full">
                    <span>Serviço realizado</span>

                    <p>
                        ${escapeHtml(
                            item.servico_realizado ||
                            "Não informado"
                        )}
                    </p>
                </div>

                <div class="history-field history-field-full">
                    <span>Observações</span>

                    <p>
                        ${escapeHtml(
                            item.observacoes ||
                            "Sem observações"
                        )}
                    </p>
                </div>
            </div>
        `;

        elements.historyContent.appendChild(
            historyElement
        );
    }
}

function openDeleteModal(maintenance) {
    selectedMaintenance = maintenance;

    elements.deletePasswordInput.value = "";

    elements.deletePasswordInput.classList.remove(
        "input-error"
    );

    elements.deletePasswordError.classList.add(
        "hidden"
    );

    openModal(
        elements.deleteModal
    );

    setTimeout(() => {
        elements.deletePasswordInput.focus();
    }, 100);
}

async function deleteMaintenance() {
    if (!selectedMaintenance) {
        return;
    }

    const password =
        elements.deletePasswordInput.value;

    if (password !== DELETE_PASSWORD) {
        elements.deletePasswordInput.classList.add(
            "input-error"
        );

        elements.deletePasswordError.classList.remove(
            "hidden"
        );

        elements.deletePasswordInput.focus();
        elements.deletePasswordInput.select();

        showToast(
            "Senha de exclusão incorreta.",
            "error"
        );

        return;
    }

    elements.deletePasswordInput.classList.remove(
        "input-error"
    );

    elements.deletePasswordError.classList.add(
        "hidden"
    );

    const maintenanceId =
        selectedMaintenance.id;

    showLoading(true);

    try {
        const result =
            await apiRequest(
                `${API_URL}/${maintenanceId}`,
                {
                    method: "DELETE"
                }
            );

        closeModal(
            elements.deleteModal
        );

        elements.deletePasswordInput.value = "";

        closeMaintenanceCard();

        await loadMaintenances({
            preserveCard: false,
            manageLoading: false
        });

        showToast(
            result.message ||
            "MP removida com sucesso.",
            "success"
        );
    } catch (error) {
        showToast(
            error.message,
            "error"
        );
    } finally {
        showLoading(false);
    }
}

function openModal(modal) {
    modal.classList.remove(
        "hidden"
    );

    document.body.style.overflow =
        "hidden";
}

function closeModal(modal) {
    modal.classList.add(
        "hidden"
    );

    const openedModal =
        document.querySelector(
            ".modal:not(.hidden)"
        );

    if (!openedModal) {
        document.body.style.overflow =
            "";
    }
}

function showLoading(show) {
    elements.loading.classList.toggle(
        "hidden",
        !show
    );
}

let toastTimer = null;

function showToast(
    message,
    type = "success"
) {
    clearTimeout(
        toastTimer
    );

    elements.toast.textContent =
        message;

    elements.toast.className =
        `toast toast-${type}`;

    toastTimer =
        setTimeout(() => {
            elements.toast.classList.add(
                "hidden"
            );
        }, 3500);
}

function getMaintenanceById(id) {
    return maintenanceList.find(
        item =>
            Number(item.id) ===
            Number(id)
    );
}

function formatDate(value) {
    if (!value) {
        return "-";
    }

    const normalized =
        String(value).substring(0, 10);

    const parts =
        normalized.split("-");

    if (parts.length !== 3) {
        return value;
    }

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function normalizeDateInput(value) {
    if (!value) {
        return "";
    }

    return String(value).substring(
        0,
        10
    );
}

function getTodayDate() {
    const now =
        new Date();

    const year =
        now.getFullYear();

    const month =
        String(
            now.getMonth() + 1
        ).padStart(2, "0");

    const day =
        String(
            now.getDate()
        ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatStatus(status) {
    const statusMap = {
        PROGRAMADA: "Programada",
        PROXIMA: "Próxima",
        VENCE_HOJE: "Vence hoje",
        ATRASADA: "Atrasada",
        INATIVA: "Inativa"
    };

    return (
        statusMap[status] ||
        status ||
        "-"
    );
}

function getStatusClass(status) {
    const classes = {
        PROGRAMADA:
            "status-programada",

        PROXIMA:
            "status-proxima",

        VENCE_HOJE:
            "status-vence-hoje",

        ATRASADA:
            "status-atrasada",

        INATIVA:
            "status-inativa"
    };

    return (
        classes[status] ||
        "status-programada"
    );
}

function getMiniCardClass(status) {
    const classes = {
        PROGRAMADA:
            "mini-card-programada",

        PROXIMA:
            "mini-card-proxima",

        VENCE_HOJE:
            "mini-card-vence-hoje",

        ATRASADA:
            "mini-card-atrasada",

        INATIVA:
            "mini-card-inativa"
    };

    return (
        classes[status] ||
        "mini-card-programada"
    );
}

function escapeHtml(value) {
    const div =
        document.createElement("div");

    div.textContent =
        value === null ||
        value === undefined
            ? ""
            : String(value);

    return div.innerHTML;
}

/* PESQUISA */

elements.searchButton.addEventListener(
    "click",
    () => {
        loadMaintenances({
            openSingleResult: true,
            preserveCard: false
        });
    }
);

elements.searchInput.addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            event.preventDefault();

            loadMaintenances({
                openSingleResult: true,
                preserveCard: false
            });
        }
    }
);

elements.deletePasswordInput.addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            event.preventDefault();

            deleteMaintenance();
        }
    }
);

/* CARTÃO */

elements.closeCardButton.addEventListener(
    "click",
    closeMaintenanceCard
);

elements.newMpButton.addEventListener(
    "click",
    openNewMpModal
);

elements.editMpButton.addEventListener(
    "click",
    () => {
        if (selectedMaintenance) {
            openEditMpModal(
                selectedMaintenance
            );
        }
    }
);

elements.deleteMpButton.addEventListener(
    "click",
    () => {
        if (selectedMaintenance) {
            openDeleteModal(
                selectedMaintenance
            );
        }
    }
);

elements.completeMpButton.addEventListener(
    "click",
    openCompleteModal
);

/* FORMULÁRIOS */

elements.mpForm.addEventListener(
    "submit",
    saveMaintenance
);

elements.completeForm.addEventListener(
    "submit",
    completeMaintenance
);

elements.confirmDeleteButton.addEventListener(
    "click",
    deleteMaintenance
);

/* AÇÕES DA TABELA */

elements.maintenanceTableBody.addEventListener(
    "click",
    async event => {
        const actionElement =
            event.target.closest(
                "[data-action]"
            );

        if (!actionElement) {
            return;
        }

        const maintenance =
            getMaintenanceById(
                actionElement.dataset.id
            );

        if (!maintenance) {
            showToast(
                "Registro não encontrado.",
                "error"
            );

            return;
        }

        const action =
            actionElement.dataset.action;

        if (action === "view") {
            await openMaintenanceCardById(
                maintenance.id,
                true
            );
        }

        if (action === "history") {
            await openHistoryModal(
                maintenance
            );
        }

        if (action === "edit") {
            openEditMpModal(
                maintenance
            );
        }

        if (action === "delete") {
            openDeleteModal(
                maintenance
            );
        }
    }
);

/* FECHAR MODAIS */

document.addEventListener(
    "click",
    event => {
        const closeButton =
            event.target.closest(
                "[data-close-modal]"
            );

        if (!closeButton) {
            return;
        }

        const modalName =
            closeButton.dataset.closeModal;

        if (modalName === "mp") {
            closeModal(
                elements.mpModal
            );
        }

        if (modalName === "complete") {
            closeModal(
                elements.completeModal
            );
        }

        if (modalName === "history") {
            closeModal(
                elements.historyModal
            );
        }

        if (modalName === "delete") {
            closeModal(
                elements.deleteModal
            );
        }
    }
);

document.addEventListener(
    "keydown",
    event => {
        if (event.key !== "Escape") {
            return;
        }

        closeModal(
            elements.mpModal
        );

        closeModal(
            elements.completeModal
        );

        closeModal(
            elements.historyModal
        );

        closeModal(
            elements.deleteModal
        );
    }
);

/*
 * Carrega somente a tabela no início.
 * O cartão permanece fechado.
 */
document.addEventListener(
    "DOMContentLoaded",
    () => {
        loadMaintenances({
            openSingleResult: false,
            preserveCard: false
        });
    }
);