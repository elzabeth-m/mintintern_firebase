
import React from "react";

const ROLE_COLORS = {
  admin: "#90EE90",
  supervisor: "black",
  intern: "#198754",
};

function AvatarLetter({ name = "U", role = "intern", size = 30 }) {
  const letter =
    name && name.trim().length > 0 ? name.charAt(0).toUpperCase() : "?";

  const bgColor = ROLE_COLORS[role.toLowerCase()] || "#ffffffff";

  return (
    <div
      className="d-flex justify-content-center align-items-center rounded-circle"
      style={{
        width: size,
        height: size,
        backgroundColor: bgColor,
        color: "white",
        fontWeight: "bold",
        fontSize: size * 0.4,
        flexShrink: 0,
      }}
    >
      {letter}
    </div>
  );
}

export default AvatarLetter;
