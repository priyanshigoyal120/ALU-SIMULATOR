// Current values stored in simple variables
let bitMode = 4; // Can be 4 or 8
let numA = 5;
let numB = 3;
let currentOp = "ADD";

// Return the maximum allowed number (15 for 4-bit, 255 for 8-bit)
function getMaxValue() {
  if (bitMode === 4) {
    return 15;
  } else {
    return 255;
  }
}

// Convert a decimal number into a binary string of the given length
function toBinary(num, bits) {
  return num.toString(2).padStart(bits, "0");
}

// Convert unsigned result to signed 2's complement value
function toSigned(num) {
  let limit = getMaxValue() + 1; // 16 for 4-bit, 256 for 8-bit
  if (num >= limit / 2) {
    return num - limit;
  }
  return num;
}

// Keep numbers within 0..15 (4-bit) or 0..255 (8-bit)
function keepInRange(value) {
  let maxVal = getMaxValue();
  let n = parseInt(value, 10);
  if (isNaN(n) || n < 0) {
    return 0;
  }
  if (n > maxVal) {
    return maxVal;
  }
  return n;
}

// Switch between 4-Bit and 8-Bit mode
function setBitMode(bits) {
  bitMode = bits;

  // Clamp inputs if switching from 8-bit down to 4-bit
  numA = keepInRange(numA);
  numB = keepInRange(numB);

  // Update page class (controls showing/hiding upper 4 bits)
  let app = document.getElementById("app");
  if (bitMode === 4) {
    app.classList.add("mode-4");
    app.classList.remove("mode-8");
  } else {
    app.classList.add("mode-8");
    app.classList.remove("mode-4");
  }

  // Update heading, input limits, and mode buttons
  document.getElementById("pageTitle").textContent = bitMode + "-Bit ALU Simulator";
  document.getElementById("rangeText").textContent = "0 to " + getMaxValue();
  document.getElementById("inputA").max = getMaxValue();
  document.getElementById("inputB").max = getMaxValue();

  document.getElementById("mode-4").classList.toggle("active", bitMode === 4);
  document.getElementById("mode-8").classList.toggle("active", bitMode === 8);

  // Update Zero and Sign flag descriptions
  document.getElementById("descZ").textContent =
    "1 when result is " + "0".repeat(bitMode);
  document.getElementById("descS").textContent =
    "Same as Bit " + (bitMode - 1) + " (1 = negative in signed)";

  calculateAndShow();
}

// Called when user types inside Input A or Input B box
function updateFromInput() {
  numA = keepInRange(document.getElementById("inputA").value);
  numB = keepInRange(document.getElementById("inputB").value);
  calculateAndShow();
}

// Called when user clicks + or - buttons
function changeNumber(which, amount) {
  if (which === "A") {
    numA = keepInRange(numA + amount);
  } else {
    numB = keepInRange(numB + amount);
  }
  calculateAndShow();
}

// Called when user clicks any of the binary bit buttons (index 0 = 128 ... 7 = 1)
function toggleBit(which, index) {
  let bin8 = (which === "A") ? toBinary(numA, 8) : toBinary(numB, 8);
  let bits = bin8.split("");

  // Flip 0 to 1, or 1 to 0
  if (bits[index] === "0") {
    bits[index] = "1";
  } else {
    bits[index] = "0";
  }

  let newNumber = parseInt(bits.join(""), 2);

  if (which === "A") {
    numA = keepInRange(newNumber);
  } else {
    numB = keepInRange(newNumber);
  }

  calculateAndShow();
}

// Called when user clicks an operation button (ADD, SUB, AND, OR, XOR, NOT)
function setOperation(op) {
  currentOp = op;
  calculateAndShow();
}

// Called when user clicks one of the quick example buttons
function loadExample(a, b, op, mode) {
  if (mode) {
    setBitMode(mode);
  }
  numA = keepInRange(a);
  numB = keepInRange(b);
  currentOp = op;
  calculateAndShow();
}

// Update all 8 bit buttons so they match the current number
function updateBitButtons(prefix, bin8) {
  let weights = [128, 64, 32, 16, 8, 4, 2, 1];

  for (let i = 0; i < 8; i++) {
    let btn = document.getElementById(prefix + "-bit-" + i);
    btn.innerHTML = bin8[i] + "<small>" + weights[i] + "</small>";

    if (bin8[i] === "1") {
      btn.classList.add("on");
    } else {
      btn.classList.remove("on");
    }
  }
}

// Highlight the selected operation button
function updateOperationButtons() {
  let allOps = ["ADD", "SUB", "AND", "OR", "XOR", "NOT"];

  for (let i = 0; i < allOps.length; i++) {
    let btn = document.getElementById("op-" + allOps[i]);
    if (allOps[i] === currentOp) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  }
}

// Smooth pulse when the result or explanation updates
function animateOutput() {
  let banner = document.querySelector(".result-banner");
  let exp = document.getElementById("explanation");

  banner.classList.remove("pop");
  exp.classList.remove("fade-in");
  void banner.offsetWidth; // Restarts CSS animation cleanly
  banner.classList.add("pop");
  exp.classList.add("fade-in");
}

// Main function: runs the ALU calculation and updates everything on the screen
function calculateAndShow() {
  let maxVal = getMaxValue();      // 15 or 255
  let wrapSize = maxVal + 1;       // 16 or 256

  let binA = toBinary(numA, bitMode);
  let binB = toBinary(numB, bitMode);
  let binA8 = toBinary(numA, 8);
  let binB8 = toBinary(numB, 8);

  // 1. Update input boxes and bit buttons
  document.getElementById("inputA").value = numA;
  document.getElementById("inputB").value = numB;
  document.getElementById("binA").textContent = binA;
  document.getElementById("binB").textContent = binB;
  updateBitButtons("a", binA8);
  updateBitButtons("b", binB8);
  updateOperationButtons();

  // Dim Input B when NOT is selected
  let cardB = document.getElementById("cardB");
  let notNote = document.getElementById("notNote");
  if (currentOp === "NOT") {
    cardB.classList.add("dimmed");
    notNote.style.display = "block";
  } else {
    cardB.classList.remove("dimmed");
    notNote.style.display = "none";
  }

  // 2. Perform the selected ALU operation
  let result = 0;
  let carryFlag = 0;
  let carries = [0, 0, 0, 0, 0, 0, 0, 0];
  let carryOut = 0;
  let symbol = "+";
  let explanation = "";

  if (currentOp === "ADD") {
    symbol = "+";

    // Calculate column-by-column carries from right (index 7) to the active leftmost bit
    let startIndex = 8 - bitMode; // 4 in 4-bit mode, 0 in 8-bit mode
    let carry = 0;
    for (let i = 7; i >= startIndex; i--) {
      carries[i] = carry;
      let sum = Number(binA8[i]) + Number(binB8[i]) + carry;
      if (sum >= 2) {
        carry = 1;
      } else {
        carry = 0;
      }
    }
    carryOut = carry;

    let total = numA + numB;
    if (total > maxVal) {
      result = total - wrapSize; // Keep only the lower 4 or 8 bits
      carryFlag = 1;
      explanation =
        "Adding " + numA + " + " + numB + " gives " + total +
        ", which is bigger than " + maxVal + ". A " + bitMode +
        "-bit ALU keeps the lower " + bitMode + " bits (" +
        toBinary(result, bitMode) + " = " + result + ") and turns ON the Carry Flag.";
    } else {
      result = total;
      explanation =
        "Adding " + numA + " (" + binA + ") and " + numB + " (" + binB +
        ") gives " + result + " (" + toBinary(result, bitMode) + ") with no carry out.";
    }
  } else if (currentOp === "SUB") {
    symbol = "-";
    if (numA < numB) {
      result = (numA - numB) + wrapSize; // 2's complement wrap-around
      carryFlag = 1;
      let signedVal = toSigned(result);
      explanation =
        "Subtracting " + numB + " from " + numA + " needs a borrow because " +
        numA + " < " + numB + ", so the Carry/Borrow Flag turns ON. In " +
        bitMode + "-bit binary the result is " + toBinary(result, bitMode) +
        " (unsigned " + result + ", signed " + signedVal + ").";
    } else {
      result = numA - numB;
      explanation =
        "Subtracting " + numB + " (" + binB + ") from " + numA + " (" + binA +
        ") gives " + result + " (" + toBinary(result, bitMode) + ") with no borrow needed.";
    }
  } else if (currentOp === "AND") {
    symbol = "AND";
    result = numA & numB;
    explanation =
      "AND outputs 1 only where BOTH Input A (" + binA + ") and Input B (" + binB +
      ") have a 1. Result: " + toBinary(result, bitMode) + " (" + result + ").";
  } else if (currentOp === "OR") {
    symbol = "OR";
    result = numA | numB;
    explanation =
      "OR outputs 1 where AT LEAST ONE of Input A (" + binA + ") or Input B (" + binB +
      ") has a 1. Result: " + toBinary(result, bitMode) + " (" + result + ").";
  } else if (currentOp === "XOR") {
    symbol = "XOR";
    result = numA ^ numB;
    explanation =
      "XOR outputs 1 where Input A (" + binA + ") and Input B (" + binB +
      ") have DIFFERENT bits. Result: " + toBinary(result, bitMode) + " (" + result + ").";
  } else if (currentOp === "NOT") {
    symbol = "NOT";
    result = maxVal - numA; // Flips all bits (0 becomes 1, 1 becomes 0)
    explanation =
      "NOT flips every bit of Input A (" + binA + ") and ignores Input B. Result: " +
      toBinary(result, bitMode) + " (" + result + ").";
  }

  let binResult = toBinary(result, bitMode);
  let binResult8 = toBinary(result, 8);

  // 3. Calculate the 3 Status Flags
  let zeroFlag = (result === 0) ? 1 : 0;
  let signFlag = (binResult[0] === "1") ? 1 : 0; // Leftmost bit (Bit 3 or Bit 7)

  // 4. Show Result Banner
  if (currentOp === "NOT") {
    document.getElementById("resultEquation").textContent = "NOT " + numA + " = " + result;
    document.getElementById("resultBinary").textContent = "NOT " + binA + " = " + binResult;
  } else {
    document.getElementById("resultEquation").textContent = numA + " " + symbol + " " + numB + " = " + result;
    document.getElementById("resultBinary").textContent = binA + " " + symbol + " " + binB + " = " + binResult;
  }

  // 5. Update Bit-by-Bit Table
  document.getElementById("carryRow").style.display = (currentOp === "ADD") ? "" : "none";
  document.getElementById("rowB").style.display = (currentOp === "NOT") ? "none" : "";
  document.getElementById("labelB").textContent = "Input B (" + symbol + ")";

  for (let i = 0; i < 8; i++) {
    document.getElementById("c-" + i).textContent = carries[i];
    document.getElementById("a-" + i).textContent = binA8[i];
    document.getElementById("b-" + i).textContent = binB8[i];
    document.getElementById("r-" + i).textContent = binResult8[i];
  }

  document.getElementById("c-out").textContent = "Out: " + carryOut;
  document.getElementById("a-dec").textContent = numA;
  document.getElementById("b-dec").textContent = numB;
  document.getElementById("r-dec").textContent = result;

  // 6. Update Explanation & Flags
  document.getElementById("explanation").textContent = explanation;
  animateOutput();

  updateFlag("boxZ", "flagZ", zeroFlag);
  updateFlag("boxC", "flagC", carryFlag);
  updateFlag("boxS", "flagS", signFlag);
}

// Helper to turn a flag box ON or OFF
function updateFlag(boxId, valueId, flagValue) {
  let box = document.getElementById(boxId);
  let val = document.getElementById(valueId);
  val.textContent = flagValue;

  if (flagValue === 1) {
    box.classList.add("on");
  } else {
    box.classList.remove("on");
  }
}

// Run once when the page loads
calculateAndShow();
