import React, { useEffect, useState } from "react";
import { useClient } from "sanity";
import { renderProject } from "./renderProject.js";

export default function ProjectPreview({ document: { displayed: project } }) {
  const client = useClient({ apiVersion: "2025-02-19" });
  const [frame, setFrame] = useState(null);
  const [mobile, setMobile] = useState(false);
  const [lead, setLead] = useState("");
  const [error, setError] = useState("");
  const id = project?.lead?._ref;
  useEffect(() => {
    let active = true;
    setLead("");
    if (id)
      client
        .fetch(
          "*[_id == $id][0].name",
          { id },
          { perspective: "drafts", useCdn: false },
        )
        .then((name) => {
          if (active) setLead(name || "Unresolved person");
        })
        .catch(() => {
          if (active) setLead("Unable to load person");
        });
    return () => {
      active = false;
    };
  }, [id, client]);
  useEffect(() => {
    if (!frame || !project) return;
    const { projectId, dataset } = client.config();
    try {
      renderProject(frame, project, lead, (image) => {
        const match = /^image-([a-zA-Z0-9]+)-(\d+x\d+)-([a-z0-9]+)$/.exec(
          image.asset?._ref || "",
        );
        return match
          ? "https://cdn.sanity.io/images/" +
              projectId +
              "/" +
              dataset +
              "/" +
              match[1] +
              "-" +
              match[2] +
              "." +
              match[3] +
              "?w=1440&fit=max"
          : null;
      });
      setError("");
    } catch {
      setError("Preview unavailable. Rebuild the site and Studio together.");
    }
  }, [frame, project, lead, client]);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        alignItems: "center",
        gap: 10,
        paddingTop: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <strong>Project preview</strong>
        <button
          type="button"
          aria-pressed={mobile}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? "Full width" : "Phone width"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <iframe
        title="Project preview"
        sandbox="allow-same-origin"
        src="/studio/static/lumos-preview.html"
        onLoad={(event) => setFrame(event.currentTarget.contentDocument)}
        style={{
          width: mobile ? "min(390px,100%)" : "100%",
          flex: 1,
          border: 0,
        }}
      />
    </div>
  );
}
