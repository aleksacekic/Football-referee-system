import { el } from "./common-view.js";
import { createEventIcon, createShirt } from "./football-view.js";
import { createActionForm } from "./match-action-form.js";
import { confirmDelete, openModal } from "./modal-view.js";

// Prozor jednog igraca ili sluzbenog lica: lista vec upisanih akcija (izmena i brisanje)
// i forma za novu. Koriste ga i modal sa dashboard-a i tabovi "Scheduled" / "Past".

function findMember(match, memberId) {
  for (const side of ["home", "away"]) {
    const { starting, substitutes, officials } = match.players[side];
    const member = [...starting, ...substitutes, ...officials].find((m) => m.id === memberId);
    if (member) return { side, member };
  }
  return null;
}

function createHeader(member, team) {
  const header = el("div", { className: "action-header" });
  if (member.lineupRole !== "STAFF") header.appendChild(createShirt(team.short, member.num));
  const text = header.appendChild(el("div"));
  text.appendChild(el("h3", { text: member.name }));
  text.appendChild(el("p", { text: member.role ? `${member.role}, ${team.name}` : team.name }));
  return header;
}

function createActionRow(event, { onEdit, onDelete }) {
  const row = el("li", { className: "action-row" });
  row.appendChild(createEventIcon(event.type));

  const text = row.appendChild(el("div", { className: "action-text" }));
  text.appendChild(el("div", { text: `${event.label}, ${event.when}` }));
  const detail = event.swappedWith ? `For ${event.swappedWith}` : event.detail;
  if (detail) text.appendChild(el("small", { text: detail }));

  [
    ["Edit", "text-button", onEdit],
    ["Delete", "text-button text-button--danger", onDelete],
  ].forEach(([label, className, onClick]) => {
    const button = el("button", {
      className,
      text: label,
      attrs: { type: "button", "aria-label": `${label} ${event.label.toLowerCase()}, ${event.when}` },
    });
    button.addEventListener("click", onClick);
    row.appendChild(button);
  });
  return row;
}

// actions.onAdd(event), onEdit(eventId, event), onDelete(eventId) — async, vracaju osvezen mec.
export function openMemberActions(matchDetails, memberId, actions) {
  let match = matchDetails;
  const { side, member: opened } = findMember(match, memberId);
  const { modal, close } = openModal(`Actions for ${opened.name}`);
  modal.appendChild(createHeader(opened, match.teams[side]));
  const content = modal.appendChild(el("div", { className: "action-content" }));

  const show = (...nodes) => {
    content.replaceChildren(...nodes);
    modal.scrollTop = 0;
    (content.querySelector("form input") ?? modal).focus({ preventScroll: true });
  };
  const title = (text) => el("h4", { text });

  // Pocetni prikaz: upisane akcije, pa forma za novu.
  function showMain() {
    const { member } = findMember(match, memberId);
    const form = createActionForm(match, side, member, {
      onSubmit: async (event) => {
        await actions.onAdd(event);
        close();
      },
    });
    if (member.events.length === 0) {
      show(form);
      return;
    }

    const list = el("ul", { className: "action-list" });
    member.events.forEach((event) =>
      list.appendChild(
        createActionRow(event, { onEdit: () => showEdit(member, event), onDelete: () => askDelete(member, event) })
      )
    );
    const add = form ? [title("Add action"), form] : [el("p", { text: "Sent off, so no new actions can be added." })];
    show(title("Added actions"), list, ...add);
  }

  function showEdit(member, event) {
    show(
      title(`Edit ${event.label.toLowerCase()}`),
      createActionForm(match, side, member, {
        event: event.raw,
        onSubmit: async (changed) => {
          match = await actions.onEdit(event.id, changed);
          showMain();
        },
        onCancel: showMain,
      })
    );
  }

  function askDelete(member, event) {
    confirmDelete({
      title: "Delete this action?",
      text: `Are you sure you want to delete "${event.label}, ${event.when}" for ${member.name}? This cannot be undone.`,
      onConfirm: async () => {
        match = await actions.onDelete(event.id);
        showMain();
      },
    });
  }

  showMain();
}
