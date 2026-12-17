(function () {
  const list = document.getElementById("message-list");
  if (!list) return;

  const conversationId = list.dataset.conversationId;
  const otherName = list.dataset.otherName;
  const form = document.getElementById("message-form");
  const textBox = document.getElementById("message-text");
  const errorList = document.getElementById("message-errors");
  const noMessages = document.getElementById("no-messages");

  function showError(message) {
    errorList.innerHTML = "";
    const li = document.createElement("li");
    li.textContent = message;
    errorList.appendChild(li);
    errorList.hidden = false;
  }

  function formatTime(sentAt) {
    return new Date(sentAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function addMessage(m) {
    const li = document.createElement("li");
    li.className = "message " + (m.isMine ? "mine" : "theirs");

    const meta = document.createElement("p");
    meta.className = "message-meta";
    const sender = document.createElement("span");
    sender.className = "message-sender";
    sender.textContent = m.isMine ? "You" : otherName;
    const time = document.createElement("span");
    time.className = "message-time";
    time.textContent = formatTime(m.sentAt);
    meta.append(sender, " ", time);

    const text = document.createElement("p");
    text.className = "message-text pre-line";
    text.textContent = m.text;

    li.append(meta, text);
    list.appendChild(li);
  }

  async function loadNewMessages() {
    try {
      const response = await fetch(`/conversations/${conversationId}/messages`);
      if (!response.ok) return;
      const messages = await response.json();
      const shown = list.children.length;
      if (messages.length > shown) {
        messages.slice(shown).forEach(addMessage);
        if (noMessages) noMessages.hidden = true;
        list.lastElementChild.scrollIntoView({ block: "end" });
      }
    } catch (e) {
      // Network hiccup: try again on the next check
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = textBox.value;
    if (!text.trim()) {
      showError("Please write a message first.");
      return;
    }
    errorList.hidden = true;
    try {
      const response = await fetch(`/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const result = await response.json();
      if (!response.ok) {
        showError((result.errors && result.errors[0]) || "Could not send the message.");
        return;
      }
      textBox.value = "";
      textBox.focus();
      await loadNewMessages();
    } catch (e) {
      showError("Could not reach the server. Please try again.");
    }
  });

  if (list.lastElementChild) list.lastElementChild.scrollIntoView({ block: "end" });
  setInterval(loadNewMessages, 5000);
})();