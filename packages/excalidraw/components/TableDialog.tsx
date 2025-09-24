import { useState, useMemo } from "react";

import { CaptureUpdateAction } from "@excalidraw/element";
import { addElementsToFrame } from "@excalidraw/element/frame";
import { getCommonBounds } from "@excalidraw/element/bounds";
import { newElement, newFrameElement } from "@excalidraw/element";
import { ROUGHNESS } from "@excalidraw/common";
import { viewportCoordsToSceneCoords } from "@excalidraw/common";

import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";

import { t } from "../i18n";
import { useUIAppState } from "../context/ui-appState";

import { Dialog } from "./Dialog";
import DialogActionButton from "./DialogActionButton";
import { TextField } from "./TextField";
import { gridIcon } from "./icons";
import { useApp as useExcalidrawApp } from "./App";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const DEFAULTS = {
  rows: 3,
  cols: 4,
  cellWidth: 120,
  cellHeight: 60,
  padding: 16,
};

const TableDialog = () => {
  const app = useExcalidrawApp();
  const appState = useUIAppState();
  const [rows, setRows] = useState<number>(DEFAULTS.rows);
  const [cols, setCols] = useState<number>(DEFAULTS.cols);
  const canCreate = useMemo(() => rows >= 1 && cols >= 1, [rows, cols]);

  if (appState.openDialog?.name !== "table") {
    return null;
  }

  const onClose = () => app.setOpenDialog(null);

  const handleCreate = () => {
    const clampedRows = clamp(Math.floor(rows), 1, 50);
    const clampedCols = clamp(Math.floor(cols), 1, 50);

    const cellW = DEFAULTS.cellWidth;
    const cellH = DEFAULTS.cellHeight;

    const cells: NonDeletedExcalidrawElement[] = [] as any;

    const tableWidth = clampedCols * cellW;
    const tableHeight = clampedRows * cellH;

    const { x: sceneCenterX, y: sceneCenterY } = viewportCoordsToSceneCoords(
      {
        clientX: app.state.width / 2 + app.state.offsetLeft,
        clientY: app.state.height / 2 + app.state.offsetTop,
      },
      app.state,
    );

    const topLeftX = sceneCenterX - tableWidth / 2;
    const topLeftY = sceneCenterY - tableHeight / 2;

    for (let r = 0; r < clampedRows; r++) {
      for (let c = 0; c < clampedCols; c++) {
        const x = topLeftX + c * cellW;
        const y = topLeftY + r * cellH;
        const rect = newElement({
          type: "rectangle",
          x,
          y,
          width: cellW,
          height: cellH,
          strokeColor: app.state.currentItemStrokeColor,
          backgroundColor: app.state.currentItemBackgroundColor,
          fillStyle: app.state.currentItemFillStyle,
          strokeWidth: app.state.currentItemStrokeWidth,
          strokeStyle: app.state.currentItemStrokeStyle,
          roughness: ROUGHNESS.architect,
          opacity: app.state.currentItemOpacity,
          roundness: null,
          locked: false,
        });
        cells.push(rect);
      }
    }

    const [x1, y1, x2, y2] = getCommonBounds(cells);
    const frame = newFrameElement({
      name: "Table",
      x: x1 - DEFAULTS.padding,
      y: y1 - DEFAULTS.padding,
      width: x2 - x1 + DEFAULTS.padding * 2,
      height: y2 - y1 + DEFAULTS.padding * 2,
    });

    app.scene.insertElements([...cells, frame]);

    let nextElements = app.scene.getElementsIncludingDeleted().slice();

    nextElements = addElementsToFrame(nextElements, cells, frame, app.state);

    const selectedElementIds = Object.fromEntries(
      [...cells, frame].map((el) => [el.id, true] as const),
    );

    app.syncActionResult({
      elements: nextElements,
      appState: {
        selectedElementIds,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });

    onClose();
  };

  return (
    <Dialog
      className="table-dialog"
      onCloseRequest={onClose}
      size={520}
      title={t("table.title")}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {gridIcon}
        <div>{t("table.description")}</div>
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
        <TextField
          label={t("table.rows")}
          defaultValue={String(rows)}
          onChange={(val) => {
            const n = parseInt(val, 10);
            if (!Number.isNaN(n)) {
              setRows(n);
            }
          }}
        />
        <TextField
          label={t("table.columns")}
          defaultValue={String(cols)}
          onChange={(val) => {
            const n = parseInt(val, 10);
            if (!Number.isNaN(n)) {
              setCols(n);
            }
          }}
        />
      </div>
      <div
        style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}
      >
        <DialogActionButton label={t("buttons.cancel")} onClick={onClose} />
        <DialogActionButton
          label={t("table.button")}
          onClick={handleCreate}
          actionType="primary"
          disabled={!canCreate}
          style={{ marginLeft: 8 }}
        />
      </div>
    </Dialog>
  );
};

export default TableDialog;
