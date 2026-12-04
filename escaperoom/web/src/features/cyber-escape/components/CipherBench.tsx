"use client";

import { useMemo, useState } from "react";
import { Button } from "./Button";
import { Feedback } from "./Feedback";
import { Field } from "./Field";
import styles from "../styles/mission.module.css";
import ui from "../styles/ui.module.css";

function vigenereDecrypt(text: string, key: string): string {
  const shifts = key
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .split("")
    .map((char) => char.charCodeAt(0) - 65);
  if (shifts.length === 0) {
    return text;
  }
  let letterIndex = 0;
  return text.replace(/[A-Za-z]/g, (char) => {
    const shift = shifts[letterIndex % shifts.length] ?? 0;
    letterIndex += 1;
    const base = char <= "Z" ? 65 : 97;
    return String.fromCharCode(((char.charCodeAt(0) - base + 26 - shift) % 26) + base);
  });
}

function topLetters(text: string) {
  const counts = new Map<string, number>();
  let total = 0;
  for (const char of text.toUpperCase()) {
    if (char >= "A" && char <= "Z") {
      counts.set(char, (counts.get(char) ?? 0) + 1);
      total += 1;
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([letter, count]) => ({
      letter,
      count,
      percent: total === 0 ? 0 : Math.round((count / total) * 100),
    }));
}

export function CipherBench({ initialText }: { initialText: string }) {
  const [buffer, setBuffer] = useState(initialText);
  const [output, setOutput] = useState("");
  const [key, setKey] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const frequency = useMemo(() => topLetters(output), [output]);

  function decodeBase64() {
    try {
      const cleaned = buffer.replace(/\s+/g, "");
      const decoded = atob(cleaned);
      // Chain transformations: the decoded file becomes the working buffer so
      // the alphabet run applies to the ciphertext, not the Base64 wrapper.
      setBuffer(decoded);
      setOutput(decoded);
      setNotice(null);
    } catch {
      setNotice("BASE64 DECODE FAILED — the buffer contains characters outside the standard alphabet.");
    }
  }

  function decrypt() {
    if (!key.trim()) {
      setNotice("KEY REQUIRED — enter the analyst's key material before running the alphabet run.");
      return;
    }
    setOutput(vigenereDecrypt(buffer, key));
    setNotice(null);
  }

  function reset() {
    setBuffer(initialText);
    setOutput("");
    setKey("");
    setNotice(null);
  }

  return (
    <div className={styles.bench}>
      <div className={styles.benchHeader}>
        <h2 className={ui.fieldLabel} style={{ color: "var(--color-accent-secondary)", fontSize: 13 }}>
          CRT-02 // DECODING WORKSPACE
        </h2>
        <span className={styles.benchNote}>LIVE LOCAL BUFFER</span>
      </div>

      <Field label="SIGNAL BUFFER (PASTE OR EDIT)" htmlFor="cipher-buffer">
        <textarea
          id="cipher-buffer"
          className={styles.benchArea}
          wrap="soft"
          value={buffer}
          onChange={(event) => setBuffer(event.target.value)}
          spellCheck={false}
        />
      </Field>

      <Field
        label="KEY MATERIAL (SUPPLIED BY ANALYST)"
        htmlFor="cipher-key"
        hint="Keys are never sent to the backend from this bench."
      >
        <input
          id="cipher-key"
          className={ui.input}
          value={key}
          onChange={(event) => setKey(event.target.value)}
          placeholder="ENTER KEY"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>

      <div className={styles.actionRow}>
        <Button variant="olive" icon="file" onClick={decodeBase64}>
          DECODE BASE64
        </Button>
        <Button icon="key" onClick={decrypt}>
          RUN ALPHABET DECRYPT
        </Button>
        <Button variant="bare" icon="replay" onClick={reset}>
          RESET
        </Button>
      </div>

      <div>
        <span className={styles.benchNote}>OUTPUT PREVIEW</span>
        <div className={styles.benchOutput} aria-live="polite">
          {output || "— no transformation applied —"}
        </div>
      </div>

      {output ? (
        <div>
          <span className={styles.benchNote}>LETTER FREQUENCY // CURRENT OUTPUT</span>
          <div className={styles.freqList}>
            {frequency.map((item) => (
              <span key={item.letter} className={styles.freqItem}>
                <span className={styles.freqLetter}>{item.letter}</span>
                {item.count} / {item.percent}%
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {notice ? (
        <Feedback tone="notice" title="BENCH NOTICE">
          {notice}
        </Feedback>
      ) : null}
    </div>
  );
}
