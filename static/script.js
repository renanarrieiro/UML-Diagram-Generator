let participants = [];
let messages = [];
let elements = [];
let itemOrder = 0;

async function loadFromCode() {
    const codeInput = document.getElementById('code-input');
    const code = codeInput.value.trim();

    if (!code) {
        alert('Por favor, cole o código PlantUML');
        return;
    }

    try {
        const response = await fetch('/parse-diagram', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ code: code })
        });

        const data = await response.json();

        if (data.success) {
            participants = data.participants;
            messages = data.messages;
            elements = data.elements || [];

            // Order is already set by backend parser, just update itemOrder counter
            const allOrders = [
                ...messages.map(m => m.order || 0),
                ...elements.map(e => e.order || 0)
            ];
            if (allOrders.length > 0) {
                itemOrder = Math.max(...allOrders) + 1;
            }

            renderParticipants();
            renderMessages();
            renderElements();
            updateParticipantSelects();

            codeInput.value = '';
            alert('Diagrama carregado com sucesso!');
        } else {
            alert('Erro ao carregar diagrama: ' + data.error);
        }
    } catch (error) {
        alert('Erro ao carregar diagrama: ' + error.message);
    }
}

function updateParticipantSelects() {
    const fromSelect = document.getElementById('message-from');
    const toSelect = document.getElementById('message-to');
    const elementParticipant = document.getElementById('element-participant');

    fromSelect.innerHTML = '<option value="">De...</option>';
    toSelect.innerHTML = '<option value="">Para...</option>';
    elementParticipant.innerHTML = '<option value="">Participante...</option>';

    participants.forEach(p => {
        fromSelect.innerHTML += `<option value="${p}">${p}</option>`;
        toSelect.innerHTML += `<option value="${p}">${p}</option>`;
        elementParticipant.innerHTML += `<option value="${p}">${p}</option>`;
    });
}

// Handle element type selection to show/hide relevant options
document.addEventListener('DOMContentLoaded', function() {
    const elementType = document.getElementById('element-type');
    if (elementType) {
        elementType.addEventListener('change', function() {
            const type = this.value;
            const optionsContainer = document.getElementById('element-options');
            const participantSelect = document.getElementById('element-participant');
            const positionSelect = document.getElementById('element-position');
            const textInput = document.getElementById('element-text');

            // Hide all by default
            optionsContainer.style.display = 'none';
            participantSelect.style.display = 'none';
            positionSelect.style.display = 'none';
            textInput.style.display = 'none';

            if (type === 'note') {
                optionsContainer.style.display = 'flex';
                participantSelect.style.display = 'block';
                positionSelect.style.display = 'block';
                textInput.style.display = 'block';
                textInput.placeholder = 'Texto da nota';
            } else if (['alt', 'opt', 'loop', 'break'].includes(type)) {
                optionsContainer.style.display = 'flex';
                textInput.style.display = 'block';
                textInput.placeholder = 'Condição';
            } else if (type === 'else') {
                optionsContainer.style.display = 'flex';
                textInput.style.display = 'block';
                textInput.placeholder = 'Condição (opcional)';
            } else if (type === 'divider') {
                optionsContainer.style.display = 'flex';
                textInput.style.display = 'block';
                textInput.placeholder = 'Texto do divisor';
            }
        });
    }
});

function addParticipant() {
    const input = document.getElementById('participant-input');
    const name = input.value.trim().toLowerCase();

    if (!name) {
        alert('Por favor, insira um nome para o participante');
        return;
    }

    if (participants.includes(name)) {
        alert('Este participante já existe');
        return;
    }

    participants.push(name);
    input.value = '';
    renderParticipants();
    updateParticipantSelects();
}

function removeParticipant(index) {
    participants.splice(index, 1);
    renderParticipants();
    updateParticipantSelects();
}

function moveParticipantUp(index) {
    if (index > 0) {
        [participants[index], participants[index - 1]] = [participants[index - 1], participants[index]];
        renderParticipants();
        updateParticipantSelects();
    }
}

function moveParticipantDown(index) {
    if (index < participants.length - 1) {
        [participants[index], participants[index + 1]] = [participants[index + 1], participants[index]];
        renderParticipants();
        updateParticipantSelects();
    }
}

function renderParticipants() {
    const list = document.getElementById('participants-list');
    list.innerHTML = '';

    participants.forEach((p, index) => {
        const div = document.createElement('div');
        div.className = 'participant-item';
        div.innerHTML = `
            <span>${p}</span>
            <div class="item-controls">
                <div class="item-controls-row">
                    <button class="control-btn" onclick="moveParticipantUp(${index})" ${index === 0 ? 'disabled' : ''}>▲</button>
                    <button class="control-btn" onclick="moveParticipantDown(${index})" ${index === participants.length - 1 ? 'disabled' : ''}>▼</button>
                    <button class="remove-btn" onclick="removeParticipant(${index})">✖</button>
                </div>
            </div>
        `;
        list.appendChild(div);
    });
}

function addMessage() {
    const from = document.getElementById('message-from').value;
    const to = document.getElementById('message-to').value;
    const text = document.getElementById('message-text').value.trim();
    const type = document.getElementById('message-type').value;
    const activateSource = document.getElementById('message-activate-source').checked;
    const activate = document.getElementById('message-activate').checked;
    const deactivate = document.getElementById('message-deactivate').checked;

    if (!from || !to) {
        alert('Por favor, selecione os participantes da mensagem');
        return;
    }

    if (!text) {
        alert('Por favor, insira o texto da mensagem');
        return;
    }

    messages.push({
        from,
        to,
        text,
        type,
        activateSource,
        activate,
        deactivate,
        order: itemOrder++
    });

    document.getElementById('message-text').value = '';
    document.getElementById('message-activate-source').checked = false;
    document.getElementById('message-activate').checked = false;
    document.getElementById('message-deactivate').checked = false;
    renderMessages();
}

function addElement() {
    const type = document.getElementById('element-type').value;

    if (!type) {
        alert('Por favor, selecione um tipo de elemento');
        return;
    }

    const element = {
        elementType: type,
        order: itemOrder++
    };

    if (type === 'note') {
        const participant = document.getElementById('element-participant').value;
        const position = document.getElementById('element-position').value;
        const text = document.getElementById('element-text').value.trim();

        if (!participant || !text) {
            alert('Por favor, preencha todos os campos para a nota');
            return;
        }

        element.participant = participant;
        element.position = position;
        element.text = text;
    } else if (['alt', 'opt', 'loop', 'break'].includes(type)) {
        const condition = document.getElementById('element-text').value.trim();
        if (!condition) {
            alert('Por favor, insira a condição');
            return;
        }
        element.condition = condition;
    } else if (type === 'else') {
        const condition = document.getElementById('element-text').value.trim();
        element.condition = condition;
    } else if (type === 'divider') {
        const text = document.getElementById('element-text').value.trim();
        if (!text) {
            alert('Por favor, insira o texto do divisor');
            return;
        }
        element.text = text;
    }

    elements.push(element);

    // Reset form
    document.getElementById('element-type').value = '';
    document.getElementById('element-text').value = '';
    document.getElementById('element-options').style.display = 'none';

    renderElements();
}

function removeElement(index) {
    elements.splice(index, 1);
    renderElements();
}

function moveElementUp(index) {
    if (index > 0) {
        [elements[index], elements[index - 1]] = [elements[index - 1], elements[index]];
        renderElements();
    }
}

function moveElementDown(index) {
    if (index < elements.length - 1) {
        [elements[index], elements[index + 1]] = [elements[index + 1], elements[index]];
        renderElements();
    }
}

function renderElements() {
    const list = document.getElementById('elements-list');
    list.innerHTML = '';

    elements.forEach((e, index) => {
        const div = document.createElement('div');
        div.className = 'element-item';

        let displayText = e.elementType.toUpperCase();
        let indent = '';

        if (e.elementType === 'note') {
            displayText = `Nota (${e.position}): ${e.text} - ${e.participant}`;
        } else if (e.elementType === 'divider') {
            displayText = `DIVIDER: ${e.text}`;
        } else if (e.condition) {
            displayText = `${e.elementType.toUpperCase()}: ${e.condition}`;
        }

        // Add indentation hint for fragment closures
        if (['else', 'end'].includes(e.elementType)) {
            indent = '  ← ';
        }

        div.innerHTML = `
            <div class="element-details">
                <span class="order-badge">#${messages.length + index + 1}</span>
                <span>${indent}${displayText}</span>
                <div class="item-controls">
                    <button class="control-btn" onclick="moveElementUp(${index})" ${index === 0 ? 'disabled' : ''}>▲</button>
                    <button class="control-btn" onclick="moveElementDown(${index})" ${index === elements.length - 1 ? 'disabled' : ''}>▼</button>
                    <button class="remove-btn" onclick="removeElement(${index})">Remover</button>
                </div>
            </div>
        `;
        list.appendChild(div);
    });
}

function getAllItemsSorted() {
    const allItems = [];

    messages.forEach((m, index) => {
        allItems.push({
            type: 'message',
            index: index,
            data: m,
            order: m.order !== undefined ? m.order : index
        });
    });

    elements.forEach((e, index) => {
        allItems.push({
            type: 'element',
            index: index,
            data: e,
            order: e.order !== undefined ? e.order : (messages.length + index)
        });
    });

    return allItems.sort((a, b) => a.order - b.order);
}

function removeItem(type, index) {
    if (type === 'message') {
        messages.splice(index, 1);
    } else {
        elements.splice(index, 1);
    }
    renderUnifiedList();
}

function moveItemUp(type, index) {
    const sortedItems = getAllItemsSorted();

    // Find the current item in the unified list
    const currentItem = sortedItems.find(item => item.type === type && item.index === index);
    if (!currentItem) return;

    const unifiedIndex = sortedItems.indexOf(currentItem);
    if (unifiedIndex > 0) {
        const previousItem = sortedItems[unifiedIndex - 1];

        // Swap order values in the unified list context
        const tempOrder = currentItem.data.order;
        currentItem.data.order = previousItem.data.order;
        previousItem.data.order = tempOrder;
    }

    renderUnifiedList();
}

function moveItemDown(type, index) {
    const sortedItems = getAllItemsSorted();

    // Find the current item in the unified list
    const currentItem = sortedItems.find(item => item.type === type && item.index === index);
    if (!currentItem) return;

    const unifiedIndex = sortedItems.indexOf(currentItem);
    if (unifiedIndex < sortedItems.length - 1) {
        const nextItem = sortedItems[unifiedIndex + 1];

        // Swap order values in the unified list context
        const tempOrder = currentItem.data.order;
        currentItem.data.order = nextItem.data.order;
        nextItem.data.order = tempOrder;
    }

    renderUnifiedList();
}

function renderUnifiedList() {
    const list = document.getElementById('unified-list');
    if (!list) return;

    list.innerHTML = '';
    const sortedItems = getAllItemsSorted();

    sortedItems.forEach((item, displayIndex) => {
        const div = document.createElement('div');

        if (item.type === 'message') {
            const m = item.data;
            div.className = 'message-item';

            let arrow = '->';
            if (m.type === 'async') arrow = '-->>';
            if (m.type === 'return') arrow = '-->';

            const isEditing = editingItem && editingItem.type === 'message' && editingItem.index === item.index;

            div.innerHTML = `
                <div class="message-details">
                    <span class="order-badge">#${displayIndex + 1}</span>
                    <span><strong>${m.from}</strong> ${arrow} <strong>${m.to}</strong></span>
                    <div class="item-controls">
                        <div class="item-controls-row">
                            <button class="control-btn" onclick="editMessage(${item.index})" title="Editar">✏️</button>
                            <button class="remove-btn" onclick="removeItem('message', ${item.index})">✖</button>
                        </div>
                        <div class="item-controls-row">
                            <button class="control-btn" onclick="moveItemUp('message', ${item.index})" ${displayIndex === 0 ? 'disabled' : ''}>▲</button>
                            <button class="control-btn" onclick="moveItemDown('message', ${item.index})" ${displayIndex === sortedItems.length - 1 ? 'disabled' : ''}>▼</button>
                        </div>
                    </div>
                </div>
                <div class="message-text">${m.text}</div>
            `;

            // Add edit form below if editing this message
            if (isEditing) {
                const editForm = document.createElement('div');
                editForm.className = 'edit-form';
                editForm.innerHTML = `
                    <h4>Editar Mensagem</h4>
                    <div class="edit-field">
                        <label>De:</label>
                        <select id="edit-msg-from-${item.index}">
                            ${participants.map(p => `<option value="${p}" ${p === m.from ? 'selected' : ''}>${p}</option>`).join('')}
                        </select>
                    </div>
                    <div class="edit-field">
                        <label>Para:</label>
                        <select id="edit-msg-to-${item.index}">
                            ${participants.map(p => `<option value="${p}" ${p === m.to ? 'selected' : ''}>${p}</option>`).join('')}
                        </select>
                    </div>
                    <div class="edit-field">
                        <label>Texto:</label>
                        <input type="text" id="edit-msg-text-${item.index}" value="${m.text}">
                    </div>
                    <div class="edit-field">
                        <label>Tipo:</label>
                        <select id="edit-msg-type-${item.index}">
                            <option value="sync" ${m.type === 'sync' ? 'selected' : ''}>Síncrona (->)</option>
                            <option value="async" ${m.type === 'async' ? 'selected' : ''}>Assíncrona (-->>)</option>
                            <option value="return" ${m.type === 'return' ? 'selected' : ''}>Retorno (-->)</option>
                            <option value="create" ${m.type === 'create' ? 'selected' : ''}>Criar objeto</option>
                            <option value="destroy" ${m.type === 'destroy' ? 'selected' : ''}>Destruir objeto</option>
                        </select>
                    </div>
                    <div class="edit-field">
                        <label class="checkbox-label">
                            <input type="checkbox" id="edit-msg-activate-source-${item.index}" ${m.activateSource ? 'checked' : ''}> Ativar origem
                        </label>
                    </div>
                    <div class="edit-field">
                        <label class="checkbox-label">
                            <input type="checkbox" id="edit-msg-activate-${item.index}" ${m.activate ? 'checked' : ''}> Ativar destino
                        </label>
                    </div>
                    <div class="edit-field">
                        <label class="checkbox-label">
                            <input type="checkbox" id="edit-msg-deactivate-${item.index}" ${m.deactivate ? 'checked' : ''}> Desativar origem
                        </label>
                    </div>
                    <div class="edit-actions">
                        <button class="primary" onclick="saveEdit('message', ${item.index})">Confirmar</button>
                        <button onclick="cancelEdit()">Cancelar</button>
                    </div>
                `;
                div.appendChild(editForm);
            }
        } else {
            const e = item.data;
            div.className = 'element-item';

            let displayText = e.elementType.toUpperCase();
            let indent = '';

            if (e.elementType === 'note') {
                displayText = `Nota (${e.position}): ${e.text} - ${e.participant}`;
            } else if (e.elementType === 'divider') {
                displayText = `DIVIDER: ${e.text}`;
            } else if (e.condition) {
                displayText = `${e.elementType.toUpperCase()}: ${e.condition}`;
            }

            if (['else', 'end'].includes(e.elementType)) {
                indent = '  ← ';
            } else if (['alt', 'opt', 'loop', 'par', 'break', 'divider'].includes(e.elementType)) {
                indent = '▶ ';
            }

            const isEditing = editingItem && editingItem.type === 'element' && editingItem.index === item.index;

            div.innerHTML = `
                <div class="element-details">
                    <span class="order-badge">#${displayIndex + 1}</span>
                    <span>${indent}${displayText}</span>
                    <div class="item-controls">
                        <div class="item-controls-row">
                            <button class="control-btn" onclick="editElement(${item.index})" title="Editar">✏️</button>
                            <button class="remove-btn" onclick="removeItem('element', ${item.index})">✖</button>
                        </div>
                        <div class="item-controls-row">
                            <button class="control-btn" onclick="moveItemUp('element', ${item.index})" ${displayIndex === 0 ? 'disabled' : ''}>▲</button>
                            <button class="control-btn" onclick="moveItemDown('element', ${item.index})" ${displayIndex === sortedItems.length - 1 ? 'disabled' : ''}>▼</button>
                        </div>
                    </div>
                </div>
            `;

            // Add edit form below if editing this element
            if (isEditing) {
                const editForm = document.createElement('div');
                editForm.className = 'edit-form';

                let formContent = '<h4>Editar Elemento</h4>';

                if (e.elementType === 'note') {
                    formContent += `
                        <div class="edit-field">
                            <label>Participante:</label>
                            <select id="edit-elem-participant-${item.index}">
                                ${participants.map(p => `<option value="${p}" ${p === e.participant ? 'selected' : ''}>${p}</option>`).join('')}
                            </select>
                        </div>
                        <div class="edit-field">
                            <label>Posição:</label>
                            <select id="edit-elem-position-${item.index}">
                                <option value="right" ${e.position === 'right' ? 'selected' : ''}>Direita</option>
                                <option value="left" ${e.position === 'left' ? 'selected' : ''}>Esquerda</option>
                                <option value="over" ${e.position === 'over' ? 'selected' : ''}>Sobre</option>
                            </select>
                        </div>
                        <div class="edit-field">
                            <label>Texto:</label>
                            <input type="text" id="edit-elem-text-${item.index}" value="${e.text || ''}">
                        </div>
                    `;
                } else if (['alt', 'opt', 'loop', 'break', 'else'].includes(e.elementType)) {
                    formContent += `
                        <div class="edit-field">
                            <label>Condição:</label>
                            <input type="text" id="edit-elem-condition-${item.index}" value="${e.condition || ''}" placeholder="${e.elementType === 'else' ? 'Condição (opcional)' : 'Condição'}">
                        </div>
                    `;
                } else if (e.elementType === 'divider') {
                    formContent += `
                        <div class="edit-field">
                            <label>Texto:</label>
                            <input type="text" id="edit-elem-text-${item.index}" value="${e.text || ''}" placeholder="Texto do divisor">
                        </div>
                    `;
                } else {
                    formContent += `<p>Este tipo de elemento não possui campos editáveis.</p>`;
                }

                formContent += `
                    <div class="edit-actions">
                        <button class="primary" onclick="saveEdit('element', ${item.index})">Confirmar</button>
                        <button onclick="cancelEdit()">Cancelar</button>
                    </div>
                `;

                editForm.innerHTML = formContent;
                div.appendChild(editForm);
            }
        }

        list.appendChild(div);
    });
}

function renderMessages() {
    renderUnifiedList();
}

function renderElements() {
    renderUnifiedList();
}

async function generateDiagram() {
    if (participants.length === 0) {
        alert('Adicione pelo menos um participante');
        return;
    }

    if (messages.length === 0 && elements.length === 0) {
        alert('Adicione pelo menos uma mensagem ou elemento');
        return;
    }

    const theme = document.getElementById('diagram-theme').value;

    try {
        const response = await fetch('/generate-diagram', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                participants: participants,
                messages: messages,
                elements: elements,
                theme: theme
            })
        });

        const data = await response.json();

        const output = document.getElementById('diagram-output');

        if (data.success) {
            output.innerHTML = `
                <div class="diagram-result">
                    <div class="diagram-image-container">
                        <div class="diagram-header">
                            <h3>Diagrama Renderizado</h3>
                            <button class="expand-btn" onclick="openDiagramModal('${data.image_url}')" title="Expandir diagrama">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
                                </svg>
                            </button>
                        </div>
                        <img src="${data.image_url}" alt="Diagrama UML" class="diagram-image" onclick="openDiagramModal('${data.image_url}')" style="cursor: pointer;" />
                    </div>
                    <div class="diagram-code-container">
                        <h3>Código PlantUML</h3>
                        <button class="copy-btn" onclick="copyCode()">Copiar Código</button>
                        <pre id="plantuml-code">${data.diagram}</pre>
                    </div>
                </div>
            `;
        } else {
            output.innerHTML = `<div class="error">Erro: ${data.error}</div>`;
        }
    } catch (error) {
        const output = document.getElementById('diagram-output');
        output.innerHTML = `<div class="error">Erro ao gerar diagrama: ${error.message}</div>`;
    }
}

function clearAll() {
    if (confirm('Tem certeza que deseja limpar tudo?')) {
        participants = [];
        messages = [];
        elements = [];
        itemOrder = 0;
        renderParticipants();
        renderMessages();
        renderElements();
        updateParticipantSelects();
        document.getElementById('diagram-output').innerHTML = '<p class="placeholder">O diagrama aparecerá aqui após a geração</p>';
    }
}

function copyCode() {
    const code = document.getElementById('plantuml-code').textContent;
    navigator.clipboard.writeText(code).then(() => {
        alert('Código copiado para a área de transferência!');
    }).catch(err => {
        alert('Erro ao copiar código: ' + err);
    });
}

function openDiagramModal(imageUrl) {
    const modal = document.getElementById('diagram-modal');
    const modalImg = document.getElementById('modal-diagram-img');

    if (modal && modalImg) {
        modalImg.src = imageUrl;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

function closeDiagramModal() {
    const modal = document.getElementById('diagram-modal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

let editingItem = null;

function editMessage(index) {
    editingItem = { type: 'message', index: index };
    renderUnifiedList();
}

function editElement(index) {
    editingItem = { type: 'element', index: index };
    renderUnifiedList();
}

function saveEdit(type, index) {
    if (type === 'message') {
        const from = document.getElementById(`edit-msg-from-${index}`).value;
        const to = document.getElementById(`edit-msg-to-${index}`).value;
        const text = document.getElementById(`edit-msg-text-${index}`).value.trim();
        const msgType = document.getElementById(`edit-msg-type-${index}`).value;
        const activateSource = document.getElementById(`edit-msg-activate-source-${index}`).checked;
        const activate = document.getElementById(`edit-msg-activate-${index}`).checked;
        const deactivate = document.getElementById(`edit-msg-deactivate-${index}`).checked;

        if (!from || !to || !text) {
            alert('Preencha todos os campos obrigatórios');
            return;
        }

        messages[index].from = from;
        messages[index].to = to;
        messages[index].text = text;
        messages[index].type = msgType;
        messages[index].activateSource = activateSource;
        messages[index].activate = activate;
        messages[index].deactivate = deactivate;
    } else {
        const element = elements[index];
        const elementType = element.elementType;

        if (elementType === 'note') {
            const participant = document.getElementById(`edit-elem-participant-${index}`).value;
            const position = document.getElementById(`edit-elem-position-${index}`).value;
            const text = document.getElementById(`edit-elem-text-${index}`).value.trim();

            if (!participant || !text) {
                alert('Preencha todos os campos obrigatórios');
                return;
            }

            elements[index].participant = participant;
            elements[index].position = position;
            elements[index].text = text;
        } else if (['alt', 'opt', 'loop', 'break'].includes(elementType)) {
            const condition = document.getElementById(`edit-elem-condition-${index}`).value.trim();
            if (!condition) {
                alert('Preencha a condição');
                return;
            }
            elements[index].condition = condition;
        } else if (elementType === 'else') {
            const condition = document.getElementById(`edit-elem-condition-${index}`).value.trim();
            elements[index].condition = condition;
        } else if (elementType === 'divider') {
            const text = document.getElementById(`edit-elem-text-${index}`).value.trim();
            if (!text) {
                alert('Preencha o texto do divisor');
                return;
            }
            elements[index].text = text;
        }
    }

    editingItem = null;
    renderUnifiedList();
}

function cancelEdit() {
    editingItem = null;
    renderUnifiedList();
}
