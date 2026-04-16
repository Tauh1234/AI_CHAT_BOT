const API_KEY = "AIzaSyASZ9wD6sV6vztjDIuwFu1jpr_lvArQV4A"; // 

async function sendMessage() {
  let inputField = document.getElementById("userInput");
  let chatBox = document.getElementById("chatBox");

  let input = inputField.value.trim();

  if (input === "") return;

  // 👤 User message show
  chatBox.innerHTML += `<p class="user"><b>You:</b> ${input}</p>`;

  inputField.value = "";

  // 🤖 Typing effect
  chatBox.innerHTML += `<p class="bot" id="typing">Bot is typing...</p>`;
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    let response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + API_KEY
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are a helpful chatbot." },
          { role: "user", content: input }
        ]
      })
    });

    let data = await response.json();

    // typing remove karo
    document.getElementById("typing").remove();

    let botReply = data.choices[0].message.content;

    // 🤖 Bot reply show
    chatBox.innerHTML += `<p class="bot"><b>Bot:</b> ${botReply}</p>`;

  } catch (error) {
    document.getElementById("typing").remove();
    chatBox.innerHTML += `<p class="bot">⚠️ Error aa gaya bhai</p>`;
    console.error(error);
  }

  // scroll auto bottom
  chatBox.scrollTop = chatBox.scrollHeight;
}