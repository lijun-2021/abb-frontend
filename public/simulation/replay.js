(function () {
    "use strict";

    var STEP_MS = (window.token_v || 600) * 2;
    var GAP_MS = 0;
    var POLL_MS = 100;
    var POLL_MAX = 300;

    var sequence = null;
    var placeIds = [];
    var placeMap = {};
    var transitionMap = {};
    var initialMarking = null;
    var state = {};
    var stepIndex = 0;
    var playing = false;
    var paused = false;
    var stepTimer = null;
    var frameId = null;
    var activeStep = null;
    var replayMode = false;
    var originalPlay = null;
    var syntheticTokenSeq = 0;
    var loadRequestId = 0;

    function setStatus(text, color) {
        var el = document.getElementById("replayStatus");
        if (!el) return;
        el.textContent = text;
        el.style.color = color || "#606266";
    }

    function clearScheduled() {
        if (stepTimer !== null) {
            clearTimeout(stepTimer);
            stepTimer = null;
        }
        if (frameId !== null) {
            cancelAnimationFrame(frameId);
            frameId = null;
        }
    }

    function modelReady() {
        return !!(window.svg && window.g1 && window.places && window.transitions &&
            window.place_json && window.place_json.length &&
            window.transition_json && window.transition_json.length);
    }

    function waitForModel(attempt) {
        if (modelReady()) {
            loadSequence();
            return;
        }
        if (attempt >= POLL_MAX) {
            setStatus("回放加载失败：Petri 网模型未就绪", "#f56c6c");
            console.error("[replay] Petri 网模型未就绪");
            return;
        }
        setTimeout(function () {
            waitForModel(attempt + 1);
        }, POLL_MS);
    }

    function normalizeMarking(raw, label) {
        var result = {};
        placeIds.forEach(function (pid) {
            result[pid] = 0;
        });

        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
            Object.keys(raw).forEach(function (pid) {
                if (!Object.prototype.hasOwnProperty.call(result, pid)) {
                    throw new Error(label + " 含未知库所：" + pid);
                }
                result[pid] = Number(raw[pid]);
            });
        } else {
            throw new Error(label + " 必须是稀疏标识对象");
        }

        Object.keys(result).forEach(function (pid) {
            if (!Number.isInteger(result[pid]) || result[pid] < 0) {
                throw new Error(label + " 中库所 " + pid + " 的标识数必须是非负整数");
            }
            if (result[pid] > placeMap[pid].capacity) {
                throw new Error(label + " 中库所 " + pid + " 超过容量 " + placeMap[pid].capacity);
            }
        });
        return result;
    }

    function sparseMarking(marking) {
        var result = {};
        placeIds.forEach(function (pid) {
            if (marking[pid] > 0) result[pid] = marking[pid];
        });
        return result;
    }

    function sparseMarkingFromState(source) {
        var result = {};
        placeIds.forEach(function (pid) {
            if (source[pid].length > 0) result[pid] = source[pid].length;
        });
        return result;
    }

    function markingText(marking) {
        return placeIds.filter(function (pid) {
            return marking[pid] > 0;
        })
            .map(function (pid) {
                return pid + "=" + marking[pid];
            }).join(", ") || "空";
    }

    function sameMarking(a, b) {
        return placeIds.every(function (pid) {
            var actual = Array.isArray(b[pid]) ? b[pid].length : b[pid];
            return a[pid] === actual;
        });
    }

    function cloneState(source) {
        var result = {};
        placeIds.forEach(function (pid) {
            result[pid] = source[pid].slice();
        });
        return result;
    }

    function makeToken(color, mark) {
        syntheticTokenSeq += 1;
        return {
            id: "replay-token-" + syntheticTokenSeq,
            color: color || "raw",
            mark: String(mark || syntheticTokenSeq)
        };
    }

    // 补位托肯沿用工件类型：优先同库所档案里的托肯类型，
    // 其次整个托肯档案的多数类型，最后兜底 raw（档案为空时）
    function defaultTokenColor(pid) {
        var list = window.token_json || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i].inplace === pid && list[i].tk_color) return list[i].tk_color;
        }
        var tally = {};
        var best = "";
        var bestCount = 0;
        list.forEach(function (token) {
            var color = token && token.tk_color;
            if (!color) return;
            tally[color] = (tally[color] || 0) + 1;
            if (tally[color] > bestCount) {
                bestCount = tally[color];
                best = color;
            }
        });
        return best || "raw";
    }

    function buildInitialState(marking) {
        var result = {};
        var used = {};
        var maxMark = 0;
        placeIds.forEach(function (pid) {
            result[pid] = [];
            used[pid] = 0;
        });

        (window.token_json || []).forEach(function (token, index) {
            var pid = token.inplace;
            if (!Object.prototype.hasOwnProperty.call(result, pid)) {
                throw new Error("当前页面托肯位于未知库所：" + pid);
            }
            if (used[pid] >= marking[pid]) {
                return; // token.json 只用来复用已有托肯，超出算法初始标识的部分忽略
            }
            var mark = Number(token.mark || index + 1);
            maxMark = Math.max(maxMark, mark);
            result[pid].push({
                id: "replay-token-" + (index + 1),
                color: token.tk_color || "raw",
                mark: String(token.mark || index + 1)
            });
            used[pid] += 1;
        });

        placeIds.forEach(function (pid) {
            while (result[pid].length < marking[pid]) {
                maxMark += 1;
                result[pid].push(makeToken(defaultTokenColor(pid), maxMark));
            }
        });
        return result;
    }

    function renderState() {
        window.place_json.forEach(function (place) {
            var tokens = state[place.id] || [];
            place.token = tokens.map(function (token) {
                var item = {};
                item[token.color] = 1;
                return item;
            });
        });

        window.places.each(function (place) {
            var tokens = state[place.id] || [];
            d3.select(this)
                .property("token_color", tokens.map(function (token) {
                    return token.color;
                }))
                .property("token_color_mark", tokens.map(function (token) {
                    return token.mark;
                }))
                .property("token_color_num", tokens.map(function () {
                    return 1;
                }));
        });

        window.update(window.svg, window.g1);
    }

    function restoreInteraction() {
        if (!replayMode) return;
        if (typeof originalPlay === "function") window.play = originalPlay;
        if (typeof window.evolution_function === "function") {
            window.transitions.on("click", window.onTransitionClick || window.evolution_function);
        }
        replayMode = false;
        originalPlay = null;
    }

    function enterReplayMode() {
        if (replayMode) return;
        originalPlay = window.play;
        window.play = function () {
            setStatus("回放进行中，请先暂停或重置回放", "#e6a23c");
        };
        if (window.timer) clearTimeout(window.timer);
        window.transitions.on("click", null);
        replayMode = true;
    }

    function rememberAttr(selection, attr) {
        selection.each(function () {
            var node = d3.select(this);
            node.attr("data-replay-old-" + attr, node.attr(attr) || "");
        });
    }

    function restoreAttr(selection, attr) {
        if (!selection) return;
        selection.each(function () {
            var node = d3.select(this);
            node.attr(attr, node.attr("data-replay-old-" + attr) || "");
            node.attr("data-replay-old-" + attr, null);
        });
    }

    function placeCenter(pid) {
        var node = window.g1.selectAll("circle.circle").filter(function (d) {
            return d.id === pid;
        });
        return {
            x: Number(node.attr("cx")),
            y: Number(node.attr("cy"))
        };
    }

    function transitionCenter(tid) {
        var node = window.g1.selectAll("rect").filter(function (d) {
            return d.id === tid;
        });
        var datum = node.datum();
        if (datum && typeof datum.x === "number") {
            return {x: datum.x, y: datum.y};
        }
        return {
            x: Number(node.attr("x")) + Number(node.attr("width")) / 2,
            y: Number(node.attr("y")) + Number(node.attr("height")) / 2
        };
    }

    function computeFiring(tid) {
        var transition = transitionMap[tid];
        if (!transition) throw new Error("序列含未知变迁：" + tid);

        var preArcs = transition.pre_arcs || {};
        var postArcs = transition.post_arcs || {};
        var preIds = Object.keys(preArcs);
        var postIds = Object.keys(postArcs);
        var next = cloneState(state);
        var consumed = [];
        var produced = [];
        var mid = transitionCenter(tid);

        preIds.forEach(function (pid) {
            var required = Math.max(1, (preArcs[pid] || []).length);
            if (next[pid].length < required) {
                throw new Error("第 " + (stepIndex + 1) + " 步 " + tid + " 不可激发：" +
                    pid + " 需要 " + required + " 个托肯，当前只有 " + next[pid].length + " 个");
            }
            for (var i = 0; i < required; i++) {
                consumed.push({token: next[pid].shift(), source: pid});
            }
        });

        postIds.forEach(function (pid) {
            var outputCount = Math.max(1, (postArcs[pid] || []).length);
            for (var i = 0; i < outputCount; i++) {
                var sourceToken = consumed[produced.length];
                var token = sourceToken ? sourceToken.token : makeToken(defaultTokenColor(pid));
                next[pid].push(token);
                if (next[pid].length > placeMap[pid].capacity) {
                    throw new Error("第 " + (stepIndex + 1) + " 步 " + tid + " 激发后 " +
                        pid + " 超过容量 " + placeMap[pid].capacity);
                }
                produced.push({
                    token: token,
                    source: sourceToken ? placeCenter(sourceToken.source) : mid,
                    target: placeCenter(pid)
                });
            }
        });

        if (produced.length === 0) {
            consumed.forEach(function (item) {
                produced.push({token: item.token, source: placeCenter(item.source), target: mid});
            });
        }

        return {next: next, produced: produced, preIds: preIds, postIds: postIds, mid: mid};
    }

    function prepareAnimation(step) {
        var transitionSelection = window.g1.selectAll("rect")
            .filter(function (d) {
                return d.id === step.event;
            });
        var inputSelection = window.g1.selectAll("circle.circle")
            .filter(function (d) {
                return step.plan.preIds.indexOf(d.id) !== -1;
            });
        var outputSelection = window.g1.selectAll("circle.circle")
            .filter(function (d) {
                return step.plan.postIds.indexOf(d.id) !== -1;
            });
        var placeSelection = window.g1.selectAll("circle.circle")
            .filter(function (d) {
                return step.plan.preIds.indexOf(d.id) !== -1 || step.plan.postIds.indexOf(d.id) !== -1;
            });

        rememberAttr(transitionSelection, "fill");
        rememberAttr(placeSelection, "fill");
        transitionSelection.attr("fill", "#f56c6c");
        inputSelection.attr("fill", "green");

        step.transitionSelection = transitionSelection;
        step.inputSelection = inputSelection;
        step.outputSelection = outputSelection;
        step.placeSelection = placeSelection;
        step.outputHighlighted = false;
        step.nodes = step.plan.produced.map(function (item) {
            var node = window.g1.append("circle")
                .attr("class", "replay-flying-token")
                .attr("cx", item.source.x)
                .attr("cy", item.source.y)
                .attr("r", window.tk_r)
                .style("pointer-events", "none");
            return {node: node, source: item.source, target: item.target, mid: step.plan.mid};
        });
    }

    function ease(t) {
        return d3.easeCubicInOut(t);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function drawAnimation(step, progress) {
        if (progress >= 0.5 && !step.outputHighlighted) {
            step.outputHighlighted = true;
            step.outputSelection.attr("fill", "green");
        }
        var first = ease(Math.min(progress * 2, 1));
        var second = ease(Math.max(0, progress * 2 - 1));
        step.nodes.forEach(function (item) {
            if (progress <= 0.5) {
                item.node
                    .attr("cx", lerp(item.source.x, item.mid.x, first))
                    .attr("cy", lerp(item.source.y, item.mid.y, first));
            } else {
                item.node
                    .attr("cx", lerp(item.mid.x, item.target.x, second))
                    .attr("cy", lerp(item.mid.y, item.target.y, second));
            }
        });
    }

    function clearStepGraphics() {
        if (!activeStep) return;
        activeStep.nodes.forEach(function (item) {
            item.node.remove();
        });
        restoreAttr(activeStep.transitionSelection, "fill");
        restoreAttr(activeStep.placeSelection, "fill");
        activeStep = null;
    }

    function finishStep() {
        var finishedId = activeStep.event;
        state = activeStep.plan.next;
        clearStepGraphics();
        renderState();

        if (stepIndex >= sequence.transitions.length) {
            playing = false;
            paused = false;
            restoreInteraction();
            setStatus("回放完成：" + stepIndex + "/" + sequence.transitions.length + " 步", "#67c23a");
            return;
        }

        if (playing) {
            setStatus("回放 " + stepIndex + "/" + sequence.transitions.length + " 步", "#606266");
            stepTimer = setTimeout(beginStep, GAP_MS);
        } else {
            setStatus("单步完成：" + stepIndex + "/" + sequence.transitions.length + " 步（" + finishedId + "）", "#606266");
        }
    }

    function tick(now) {
        frameId = null;
        if (!activeStep || paused) return;
        if (activeStep.lastTime === null) activeStep.lastTime = now;
        activeStep.elapsed += now - activeStep.lastTime;
        activeStep.lastTime = now;

        var progress = Math.min(activeStep.elapsed / STEP_MS, 1);
        drawAnimation(activeStep, progress);
        if (progress < 1) {
            frameId = requestAnimationFrame(tick);
        } else {
            finishStep();
        }
    }

    function beginStep() {
        stepTimer = null;
        if (!sequence || activeStep || stepIndex >= sequence.transitions.length) return;

        var tid = sequence.transitions[stepIndex];
        try {
            var plan = computeFiring(tid);

            enterReplayMode();
            stepIndex += 1;
            activeStep = {
                event: tid,
                plan: plan,
                elapsed: 0,
                lastTime: null,
                nodes: []
            };
            prepareAnimation(activeStep);
            setStatus("回放 " + stepIndex + "/" + sequence.transitions.length + "：" + tid, "#e6a23c");
            frameId = requestAnimationFrame(tick);
        } catch (error) {
            fail(error.message);
        }
    }

    function fail(message) {
        clearScheduled();
        clearStepGraphics();
        playing = false;
        paused = false;
        restoreInteraction();
        setStatus("回放错误：" + message, "#f56c6c");
        console.error("[replay]", message);
    }

    function resetState() {
        state = buildInitialState(initialMarking);
        stepIndex = 0;
        renderState();
    }

    function replayPlay() {
        if (!sequence) return;
        if (activeStep) {
            playing = true;
            if (paused) {
                paused = false;
                activeStep.lastTime = null;
                frameId = requestAnimationFrame(tick);
            }
            return;
        }
        if (stepIndex >= sequence.transitions.length) {
            setStatus("回放已完成，请先点击“回放重置”", "#e6a23c");
            return;
        }
        if (stepIndex === 0) resetState();
        playing = true;
        paused = false;
        beginStep();
    }

    function replayPause() {
        if (!sequence) return;
        playing = false;
        if (stepTimer !== null) {
            clearTimeout(stepTimer);
            stepTimer = null;
        }
        if (activeStep) {
            paused = true;
            if (frameId !== null) {
                cancelAnimationFrame(frameId);
                frameId = null;
            }
            activeStep.lastTime = null;
        }
        setStatus("回放已暂停：" + stepIndex + "/" + sequence.transitions.length + " 步", "#e6a23c");
    }

    function replayStep() {
        if (!sequence) return;
        if (activeStep) {
            if (paused) {
                paused = false;
                activeStep.lastTime = null;
                frameId = requestAnimationFrame(tick);
            } else {
                setStatus("当前步骤动画进行中", "#e6a23c");
            }
            return;
        }
        if (stepIndex >= sequence.transitions.length) {
            setStatus("回放已完成，请先点击“回放重置”", "#e6a23c");
            return;
        }
        if (stepIndex === 0) resetState();
        playing = false;
        paused = false;
        beginStep();
    }

    function replayReset() {
        clearScheduled();
        clearStepGraphics();
        restoreInteraction();
        playing = false;
        paused = false;
        if (sequence) {
            resetState();
            setStatus("回放已重置：0/" + sequence.transitions.length + " 步", "#606266");
        }
    }

    function validateAndLoad(data) {
        if (!data || !Array.isArray(data.transitions)) {
            throw new Error("JSON 必须包含 transitions 数组");
        }

        placeIds = window.place_json.map(function (place) {
            return place.id;
        });
        placeMap = {};
        transitionMap = {};
        window.place_json.forEach(function (place) {
            placeMap[place.id] = place;
        });
        window.transition_json.forEach(function (transition) {
            transitionMap[transition.id] = transition;
        });

        data.transitions.forEach(function (tid, index) {
            if (typeof tid !== "string" || !tid) {
                throw new Error("第 " + (index + 1) + " 步必须是变迁 id 字符串");
            }
            if (!transitionMap[tid]) throw new Error("第 " + (index + 1) + " 步含未知变迁：" + tid);
        });

        initialMarking = normalizeMarking(data.initial_marking, "initial_marking");
        sequence = data;
        resetState();
        setStatus("回放已加载，共 " + sequence.transitions.length + " 步", "#67c23a");
    }

    function sequenceUrl(batchId) {
        var db = (window.PETRI_DATA_SOURCE === "db");
        var batch = batchId || new URLSearchParams(window.location.search).get("batch_id") || "";
        var useApi = db || !!batch;

        var url = useApi
            ? (window.PETRI_API_BASE || "/api/petri").replace(/\/+$/, "") + "/firing_sequence.json"
            : "./firing_sequence.json";

        var query = [];
        if (useApi && batch) {
            query.push("batch_id=" + encodeURIComponent(batch));
        }
        query.push("t=" + new Date().getTime());

        return url + (url.indexOf("?") === -1 ? "?" : "&") + query.join("&");
    }

    function loadSequence() {
        var requestId = ++loadRequestId;
        $.getJSON(sequenceUrl(), function (data) {
            if (requestId !== loadRequestId) return;
            try {
                validateAndLoad(data);
            } catch (error) {
                fail(error.message);
            }
        }).fail(function (xhr, textStatus, error) {
            if (requestId !== loadRequestId) return;
            setStatus("回放加载失败：" + (error || textStatus), "#f56c6c");
            console.error("[replay] firing_sequence.json 加载失败", error);
        });
    }

    function loadBatch(batchId, callback) {
        var requestId = ++loadRequestId;

        clearScheduled();
        clearStepGraphics();
        restoreInteraction();
        playing = false;
        paused = false;

        if (window.timer) {
            clearTimeout(window.timer);
            window.timer = null;
        }
        if (window.g1) {
            window.g1.selectAll(".node").interrupt();
            window.g1.selectAll("circle.circle").attr("fill", "white");
            window.g1.selectAll("rect.rect").attr("fill", "white");
        }

        $.getJSON(sequenceUrl(batchId), function (data) {
            if (requestId !== loadRequestId) return;
            try {
                validateAndLoad(data);
            } catch (error) {
                setStatus("批次切换失败：" + error.message, "#f56c6c");
                if (callback) callback(error);
                return;
            }
            if (callback) callback(null);
        }).fail(function (xhr, textStatus, error) {
            if (requestId !== loadRequestId) return;
            var message = error || textStatus;
            setStatus("批次切换失败：" + message, "#f56c6c");
            if (callback) callback(new Error(message));
        });
    }

    window.replayPlay = replayPlay;
    window.replayPause = replayPause;
    window.replayStep = replayStep;
    window.replayReset = replayReset;
    window.replayLoadBatch = loadBatch;

    $(function () {
        waitForModel(0);
    });
})();