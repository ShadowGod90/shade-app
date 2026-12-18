import React from "react";
import { initialsOf, colorFromString } from "../lib/util";

export default function Avatar({ name, src, size = 44, color }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        style={{ width: size, height: size }}
        className="rounded-full object-cover shrink-0"
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        backgroundColor: color || colorFromString(name),
      }}
      className="rounded-full flex items-center justify-center text-white font-medium shrink-0"
    >
      {initialsOf(name)}
    </div>
  );
}
