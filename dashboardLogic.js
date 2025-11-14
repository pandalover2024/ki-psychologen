const userId = localStorage.getItem("userUID");
if (!userId) window.location.href = "index.html";

const messagesBox = document.getElementById("messages");
const typing = document.getElementById("typing");
const input = document.getElementById("inputMsg");

// THEME SWITCH
window.switchTheme = function (theme) {
  document.body.className = "theme-" + theme;
};

// ADD MSG
function addMsg(text, who) {
  const div = document.createElement("div");
  div.className = who === "user" ? "msg-user" : "msg-ai";
  div.textContent = text;
  messagesBox.appendChild(div);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

// LOAD HISTORY
async function loadHistory() {
  const res = await fetch("http://localhost:3000/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user: userId })
  });

  const data = await res.json();
  data.forEach(msg => addMsg(msg.text, msg.role));
}
loadHistory();

// SEND
window.sendMessage = async () => {
  const text = input.value.trim();
  if (!text) return;

  addMsg(text, "user");
  input.value = "";

  typing.style.display = "flex";

  const res = await fetch("http://localhost:3000/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: text, user: userId })
  });

  const data = await res.json();

  typing.style.display = "none";
  addMsg(data.content, "ai");
};
