(function () {
  const section = document.getElementById("comments");
  if (!section) return;

  const itemId = section.dataset.itemId;
  const errorList = document.getElementById("comment-errors");

  function showError(message) {
    errorList.innerHTML = "";
    const li = document.createElement("li");
    li.textContent = message;
    errorList.appendChild(li);
    errorList.hidden = false;
  }

  async function sendRequest(method, url, data) {
    errorList.hidden = true;
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: data ? JSON.stringify(data) : undefined,
      });
      const result = await response.json();
      if (response.ok) {
        window.location.reload();
        return;
      }
      showError((result.errors && result.errors[0]) || "Something went wrong.");
    } catch (e) {
      showError("Could not reach the server. Please try again.");
    }
  }

  const commentForm = document.getElementById("comment-form");
  if (commentForm) {
    commentForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = document.getElementById("comment-text").value;
      if (!text.trim()) {
        showError("Please write a comment first.");
        return;
      }
      sendRequest("POST", `/items/${itemId}/comments`, { text });
    });
  }

  section.addEventListener("click", (event) => {
    const replyButton = event.target.closest(".reply-comment");
    if (!replyButton) return;

    const commentLi = replyButton.closest(".comment");
    const form = commentLi.querySelector(".reply-form");

    const isOpen = !form.hidden;
    form.hidden = isOpen;
    replyButton.setAttribute("aria-expanded", String(!isOpen));

    if (!isOpen) {
      form.querySelector("textarea").focus();
    }
  });

  section.addEventListener("submit", (event) => {
    const form = event.target.closest(".reply-form");
    if (!form) return;
    event.preventDefault();

    const commentId = form.closest(".comment").dataset.commentId;
    const text = form.querySelector("textarea").value;
    if (!text.trim()) {
      showError("Please write a reply first.");
      return;
    }
    sendRequest("POST", `/items/${itemId}/comments`, {
      text,
      parentCommentId: commentId,
    });
  });

  section.addEventListener("click", (event) => {
    const deleteButton = event.target.closest(".delete-comment");
    if (!deleteButton) return;

    const commentId = deleteButton.closest(".comment").dataset.commentId;
    if (!confirm("Delete this comment? This can't be undone.")) return;
    sendRequest("DELETE", `/items/${itemId}/comments/${commentId}`);
  });

  section.addEventListener("click", (event) => {
    const editButton = event.target.closest(".edit-comment");
    if (!editButton) return;

    const form = document.getElementById(
      editButton.getAttribute("aria-controls"),
    );
    form.hidden = false;
    editButton.setAttribute("aria-expanded", "true");
    form.querySelector("textarea").focus();
  });

  section.addEventListener("click", (event) => {
    const cancelButton = event.target.closest(".cancel-edit");
    if (!cancelButton) return;

    const form = cancelButton.closest(".edit-form");
    form.reset();
    form.hidden = true;

    const editButton = section.querySelector(`[aria-controls="${form.id}"]`);
    editButton.setAttribute("aria-expanded", "false");
    editButton.focus();
  });

  section.addEventListener("submit", (event) => {
    const form = event.target.closest(".edit-form");
    if (!form) return;
    event.preventDefault();

    const commentId = form.closest(".comment").dataset.commentId;
    const text = form.querySelector("textarea").value;
    if (!text.trim()) {
      showError("A comment can't be empty.");
      return;
    }
    sendRequest("PUT", `/items/${itemId}/comments/${commentId}`, { text });
  });
})();
