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
})();
