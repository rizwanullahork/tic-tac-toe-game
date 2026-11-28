const boxes = document.querySelectorAll(".box");
const statusMsg = document.getElementById("status-msg");
const newRoundBtn = document.getElementById("new-round-btn");
const resetAllBtn = document.getElementById("reset-all-btn");
const modeButtons = document.querySelectorAll(".mode-btn");
const scoreOEl = document.getElementById("score-o");
const scoreXEl = document.getElementById("score-x");
const scoreDrawsEl = document.getElementById("score-draws");
const labelOEl = document.getElementById("label-o");
const labelXEl = document.getElementById("label-x");

const WIN_PATTERNS = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];

const state = {
    board: Array(9).fill(""),
    currentPlayer: "O",
    gameActive: true,
    mode: "pvp",
    isAiThinking: false,
    aiTimeoutId: null,
    scores: {
        O: 0,
        X: 0,
        draws: 0,
    },
};

function getCellPositionLabel(index) {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    return `Row ${row}, Column ${col}`;
}

function updateScoreboard() {
    scoreOEl.textContent = state.scores.O;
    scoreXEl.textContent = state.scores.X;
    scoreDrawsEl.textContent = state.scores.draws;
    labelOEl.textContent = state.mode === "ai" ? "You (O)" : "Player O";
    labelXEl.textContent = state.mode === "ai" ? "AI (X)" : "Player X";
}

function setStatus(text, type = "") {
    statusMsg.textContent = text;
    statusMsg.className = "status-msg";
    if (type) {
        statusMsg.classList.add(type);
    }
}

function findWinningPattern(board) {
    for (const pattern of WIN_PATTERNS) {
        const [a, b, c] = pattern;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return pattern;
        }
    }
    return null;
}

function getWinner(board) {
    const pattern = findWinningPattern(board);
    return pattern ? board[pattern[0]] : null;
}

function isBoardFull(board) {
    return board.every((cell) => cell !== "");
}

function disableBoard() {
    boxes.forEach((box) => {
        box.disabled = true;
    });
}

function handleWin(winner, winningPattern) {
    state.gameActive = false;
    state.scores[winner] += 1;
    updateScoreboard();

    winningPattern.forEach((idx) => {
        boxes[idx].classList.add("win");
    });

    disableBoard();

    if (state.mode === "ai") {
        setStatus(winner === "O" ? "Congratulations! You Win!" : "AI Wins! Try Again!", "win");
    } else {
        setStatus(`Congratulations! Player ${winner} Wins!`, "win");
    }
}

function handleDraw() {
    state.gameActive = false;
    state.scores.draws += 1;
    updateScoreboard();
    disableBoard();
    setStatus("It's a Draw!", "draw");
}

function makeMove(index, player) {
    if (!state.gameActive || state.board[index] !== "") {
        return false;
    }

    state.board[index] = player;
    const box = boxes[index];
    box.textContent = player;
    box.classList.add(player.toLowerCase());
    box.disabled = true;
    box.setAttribute("aria-label", `${getCellPositionLabel(index)}, ${player}`);

    const winningPattern = findWinningPattern(state.board);
    if (winningPattern) {
        handleWin(player, winningPattern);
        return true;
    }

    if (isBoardFull(state.board)) {
        handleDraw();
        return true;
    }

    state.currentPlayer = player === "O" ? "X" : "O";

    if (state.mode === "ai" && state.currentPlayer === "X") {
        setStatus("AI is thinking...");
        scheduleAiMove();
    } else {
        const turnLabel = state.mode === "ai" ? "Your Turn (O)" : `Player ${state.currentPlayer}'s Turn`;
        setStatus(turnLabel);
    }

    return true;
}

function minimax(board, depth, isMaximizing) {
    const winner = getWinner(board);
    if (winner === "X") return 10 - depth;
    if (winner === "O") return depth - 10;
    if (isBoardFull(board)) return 0;

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = "X";
                const score = minimax(board, depth + 1, false);
                board[i] = "";
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = "O";
                const score = minimax(board, depth + 1, true);
                board[i] = "";
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

function getBestMove(board) {
    let bestScore = -Infinity;
    let bestMove = -1;

    for (let i = 0; i < board.length; i++) {
        if (board[i] === "") {
            board[i] = "X";
            const score = minimax(board, 0, false);
            board[i] = "";
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    return bestMove;
}

function scheduleAiMove() {
    state.isAiThinking = true;
    clearTimeout(state.aiTimeoutId);
    state.aiTimeoutId = setTimeout(() => {
        state.isAiThinking = false;
        if (!state.gameActive || state.mode !== "ai" || state.currentPlayer !== "X") {
            return;
        }
        const move = getBestMove([...state.board]);
        if (move !== -1) {
            makeMove(move, "X");
        }
    }, 300);
}

function resetRound() {
    clearTimeout(state.aiTimeoutId);
    state.isAiThinking = false;
    state.board.fill("");
    state.currentPlayer = "O";
    state.gameActive = true;

    boxes.forEach((box, idx) => {
        box.textContent = "";
        box.disabled = false;
        box.classList.remove("o", "x", "win");
        box.setAttribute("aria-label", `${getCellPositionLabel(idx)}, empty`);
    });

    setStatus(state.mode === "ai" ? "Your Turn (O)" : "Player O's Turn");
}

function resetAll() {
    state.scores = { O: 0, X: 0, draws: 0 };
    updateScoreboard();
    resetRound();
}

function setMode(newMode) {
    if (state.mode === newMode) return;
    state.mode = newMode;

    modeButtons.forEach((btn) => {
        const isActive = btn.dataset.mode === newMode;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
    });

    resetAll();
}

boxes.forEach((box) => {
    box.addEventListener("click", () => {
        if (state.isAiThinking || !state.gameActive) return;
        if (state.mode === "ai" && state.currentPlayer !== "O") return;

        const index = Number(box.dataset.index);
        makeMove(index, state.currentPlayer);
    });
});

modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        setMode(btn.dataset.mode);
    });
});

newRoundBtn.addEventListener("click", resetRound);
resetAllBtn.addEventListener("click", resetAll);

updateScoreboard();
resetRound();
