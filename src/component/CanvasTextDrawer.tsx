import { useRef, useState } from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";

const CanvasTextDrawer: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [submittedText, setSubmittedText] = useState("");
    const [processedText, setProcessedText] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        setIsDrawing(true);
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                const rect = canvas.getBoundingClientRect();
                ctx.beginPath();
                ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
            }
        }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                const rect = canvas.getBoundingClientRect();
                ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                ctx.strokeStyle = "black";
                ctx.lineWidth = 5; // Thicker stroke for drawing
                ctx.stroke();
            }
        }
    };

    const handlePointerUp = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                ctx.closePath();
            }
        }
    };

    const handleClearCanvas = () => {
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "white"; // Set the background color to white
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
        }
        setSubmittedText("");
        setProcessedText("");
    };

    const handleSubmit = async () => {
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
                // Force white background to ensure proper background color
                const tempCanvas = document.createElement("canvas");
                tempCanvas.width = canvas.width;
                tempCanvas.height = canvas.height;
                const tempCtx = tempCanvas.getContext("2d");
                if (tempCtx) {
                    tempCtx.fillStyle = "white";
                    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
                    tempCtx.drawImage(canvas, 0, 0);
                }

                const dataURL = tempCanvas.toDataURL("image/png");
                setSubmittedText(dataURL);
                setIsLoading(true);

                try {
                    const response = await fetch(
                        "http://172.20.0.1:8090/convert-to-text",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({ image_base64: dataURL.split(",")[1] }),
                        }
                    );

                    if (response.ok) {
                        const data = await response.json();
                        const recognizedText = data.text || "No text found";
                        setProcessedText(recognizedText);
                    } else {
                        const errorText = await response.text();
                        console.error("Error Response:", errorText);
                        setProcessedText(`Error: ${response.statusText}`);
                    }
                } catch (error: unknown) {
                    if (error instanceof Error) {
                        console.error("Error:", error.message);
                        setProcessedText(`Error: ${error.message}`);
                    } else {
                        console.error("Unknown error:", error);
                        setProcessedText("Error: An unknown error occurred");
                    }
                } finally {
                    setIsLoading(false);
                }
            }
        }
    };

    const handleSave = () => {
        const doc = new Document({
            sections: [
                {
                    properties: {},
                    children: [
                        new Paragraph({
                            children: [
                                new TextRun(processedText),
                            ],
                        }),
                    ],
                },
            ],
        });

        Packer.toBlob(doc).then((blob) => {
            saveAs(blob, "recognized_text.docx");
        });
    };

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                marginTop: "20px",
            }}
        >
            <div style={{ display: "flex", flexDirection: "row", width: "100%" }}>
                <div style={{ flex: 2, marginRight: "10px" }}>
                    <canvas
                        ref={canvasRef}
                        width={800}
                        height={400}
                        style={{
                            border: "1px solid #ccc",
                            backgroundColor: "white", // Set canvas background color to white
                            touchAction: "none",
                        }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                    ></canvas>
                    {isLoading && (
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "center",
                                marginTop: "10px",
                            }}
                        >
                            <p>Processing...</p>
                        </div>
                    )}
                    <div className="gap">
                        <button className="clear" onClick={handleClearCanvas} style={{ marginTop: "10px" }}>
                            Clear Canvas
                        </button>

                        <button
                            onClick={handleSubmit}
                            style={{
                                marginTop: "10px",
                                backgroundColor: "#007BFF",
                                color: "white",
                                padding: "10px",
                            }}
                            disabled={isLoading}
                        >
                            Submit
                        </button>
                    </div>
                </div>
                <div style={{ flex: 1, padding: "10px", border: "1px solid #ccc" }}>
                    <h3>Recognized Text</h3>
                    <div
                        style={{
                            height: "200px",
                            overflowY: "auto",
                            border: "1px solid #ddd",
                            padding: "10px",
                            backgroundColor: "#f9f9f9",
                            color: "black",
                        }}
                    >
                        {processedText ? processedText : "Converted text will appear here."}
                    </div>

                    <button onClick={handleSave}>Save</button>
                </div>
            </div>
        </div>
    );
};

export default CanvasTextDrawer;