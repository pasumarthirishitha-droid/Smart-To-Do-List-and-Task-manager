/* ==========================================================================
   TaskFlow — Smart To-Do List & Task Manager Logic
   ========================================================================== */

// LocalStorage keys
const STORAGE_KEY = "taskflow_tasks";
const THEME_KEY = "taskflow_theme";

// Application state
let tasks = [];
let currentFilter = "all"; // "all" | "pending" | "completed"
let searchQuery = "";

// ---------- DOM Elements ----------
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDeadlineInput = document.getElementById("taskDeadline");
const taskPriorityInput = document.getElementById("taskPriority");

const taskListEl = document.getElementById("taskList");
const emptyStateEl = document.getElementById("emptyState");
const emptyTitleEl = document.getElementById("emptyTitle");
const emptyMessageEl = document.getElementById("emptyMessage");

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");

// Filter controls (both sidebar nav items and main filter tabs)
const navItems = document.querySelectorAll(".nav-item[data-filter]");
const filterTabs = document.querySelectorAll(".filter-tab[data-filter]");

// Statistics & Progress elements
const totalTasksEl = document.getElementById("totalTasksCount");
const pendingTasksEl = document.getElementById("pendingTasksCount");
const completedTasksEl = document.getElementById("completedTasksCount");
const navBadgeAll = document.getElementById("navBadgeAll");
const navBadgePending = document.getElementById("navBadgePending");
const navBadgeCompleted = document.getElementById("navBadgeCompleted");
const progressPercentEl = document.getElementById("progressPercent");
const progressBarEl = document.getElementById("progressBar");
const progressHintEl = document.getElementById("progressHint");

// Theme & Date elements
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeLabel = document.getElementById("themeLabel");
const currentDateDisplay = document.getElementById("currentDateDisplay");

// Mobile Sidebar elements
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const openSidebarBtn = document.getElementById("openSidebarBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");

// Edit Modal elements
const editModal = document.getElementById("editModal");
const editTaskForm = document.getElementById("editTaskForm");
const editTaskIdInput = document.getElementById("editTaskId");
const editTaskTitleInput = document.getElementById("editTaskTitle");
const editTaskDeadlineInput = document.getElementById("editTaskDeadline");
const editTaskPriorityInput = document.getElementById("editTaskPriority");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// ---------- Initialization ----------
document.addEventListener("DOMContentLoaded", init);

function init() {
  displayCurrentDate();
  loadTheme();
  loadTasks();
  bindEvents();
  render();
}

/**
 * Displays today's formatted date in the dashboard header.
 */
function displayCurrentDate() {
  const today = new Date();
  const options = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
  currentDateDisplay.textContent = today.toLocaleDateString(undefined, options);
}

/**
 * Attaches all event listeners for forms, filters, search, theme, and modals.
 */
function bindEvents() {
  // Add new task
  taskForm.addEventListener("submit", handleAddTask);

  // Search tasks in real time
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    clearSearchBtn.classList.toggle("hidden", searchQuery === "");
    render();
  });

  // Clear search input
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearSearchBtn.classList.add("hidden");
    searchInput.focus();
    render();
  });

  // Sidebar navigation filter clicks
  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      setFilter(btn.dataset.filter);
      closeMobileSidebar();
    });
  });

  // Main filter tab clicks
  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setFilter(tab.dataset.filter);
    });
  });

  // Clear all completed tasks
  clearCompletedBtn.addEventListener("click", clearCompletedTasks);

  // Theme toggle
  themeToggleBtn.addEventListener("click", toggleTheme);

  // Mobile sidebar open/close
  openSidebarBtn.addEventListener("click", openMobileSidebar);
  closeSidebarBtn.addEventListener("click", closeMobileSidebar);
  sidebarOverlay.addEventListener("click", closeMobileSidebar);

  // Edit modal events
  editTaskForm.addEventListener("submit", handleSaveEdit);
  closeModalBtn.addEventListener("click", closeEditModal);
  cancelEditBtn.addEventListener("click", closeEditModal);
  editModal.addEventListener("click", (e) => {
    if (e.target === editModal) closeEditModal();
  });

  // Close modal or mobile sidebar with Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeEditModal();
      closeMobileSidebar();
    }
  });
}

// ---------- LocalStorage Helpers ----------
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Could not load tasks from LocalStorage:", error);
    tasks = [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks to LocalStorage:", error);
  }
}

// ---------- Theme Management ----------
function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeLabel.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
}

// ---------- Mobile Sidebar Helpers ----------
function openMobileSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("active");
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("active");
}

// ---------- Task CRUD Operations ----------
function handleAddTask(e) {
  e.preventDefault();

  const title = taskTitleInput.value.trim();
  if (!title) return;

  const newTask = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title,
    deadline: taskDeadlineInput.value || "",
    priority: taskPriorityInput.value || "medium",
    completed: false,
    createdAt: new Date().toISOString()
  };

  // Add newest task at the top of the list
  tasks.unshift(newTask);
  saveTasks();

  // Reset form inputs
  taskForm.reset();
  taskPriorityInput.value = "medium";
  taskTitleInput.focus();

  render();
}

function toggleTaskStatus(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function clearCompletedTasks() {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  render();
}

// ---------- Edit Modal Operations ----------
function openEditModal(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  editTaskIdInput.value = task.id;
  editTaskTitleInput.value = task.title;
  editTaskDeadlineInput.value = task.deadline;
  editTaskPriorityInput.value = task.priority;

  editModal.classList.remove("hidden");
  editTaskTitleInput.focus();
}

function closeEditModal() {
  editModal.classList.add("hidden");
}

function handleSaveEdit(e) {
  e.preventDefault();

  const id = editTaskIdInput.value;
  const updatedTitle = editTaskTitleInput.value.trim();
  if (!updatedTitle) return;

  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.title = updatedTitle;
  task.deadline = editTaskDeadlineInput.value || "";
  task.priority = editTaskPriorityInput.value || "medium";

  saveTasks();
  closeEditModal();
  render();
}

// ---------- Filtering & Rendering ----------
function setFilter(filter) {
  currentFilter = filter;

  // Keep sidebar nav items and filter tabs synchronized
  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.filter === filter);
  });

  filterTabs.forEach((tab) => {
    const isActive = tab.dataset.filter === filter;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  render();
}

function getFilteredTasks() {
  return tasks.filter((task) => {
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "pending" && !task.completed) ||
      (currentFilter === "completed" && task.completed);

    const matchesSearch =
      searchQuery === "" || task.title.toLowerCase().includes(searchQuery);

    return matchesFilter && matchesSearch;
  });
}

function render() {
  updateStats();
  renderTaskList();
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Dashboard stat cards
  totalTasksEl.textContent = total;
  pendingTasksEl.textContent = pending;
  completedTasksEl.textContent = completed;

  // Sidebar navigation badges
  navBadgeAll.textContent = total;
  navBadgePending.textContent = pending;
  navBadgeCompleted.textContent = completed;

  // Sidebar progress bar
  progressPercentEl.textContent = `${percent}%`;
  progressBarEl.style.width = `${percent}%`;

  if (total === 0) {
    progressHintEl.textContent = "Add a task to get started";
  } else if (completed === total) {
    progressHintEl.textContent = "All tasks completed! Great job.";
  } else {
    progressHintEl.textContent = `${completed} of ${total} tasks completed`;
  }

  // Show "Clear Completed" button only when there are completed tasks
  clearCompletedBtn.classList.toggle("hidden", completed === 0);
}

function renderTaskList() {
  const filteredTasks = getFilteredTasks();
  taskListEl.innerHTML = "";

  if (filteredTasks.length === 0) {
    showEmptyState();
    return;
  }

  emptyStateEl.classList.add("hidden");

  filteredTasks.forEach((task) => {
    const li = createTaskElement(task);
    taskListEl.appendChild(li);
  });
}

function showEmptyState() {
  emptyStateEl.classList.remove("hidden");

  if (searchQuery !== "") {
    emptyTitleEl.textContent = "No matching tasks";
    emptyMessageEl.textContent = `No tasks found matching "${searchInput.value.trim()}".`;
  } else if (currentFilter === "pending") {
    emptyTitleEl.textContent = "No pending tasks";
    emptyMessageEl.textContent = "You're all caught up! Enjoy your free time.";
  } else if (currentFilter === "completed") {
    emptyTitleEl.textContent = "No completed tasks yet";
    emptyMessageEl.textContent = "Mark a task as completed to see it here.";
  } else {
    emptyTitleEl.textContent = "No tasks yet";
    emptyMessageEl.textContent = "Add your first task above to start organizing your workflow.";
  }
}

/**
 * Creates a DOM <li> element for a single task item.
 */
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " completed" : ""}`;

  // Left side: Checkbox + Content
  const leftDiv = document.createElement("div");
  leftDiv.className = "task-left";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as ${task.completed ? "pending" : "completed"}`);
  checkbox.addEventListener("change", () => toggleTaskStatus(task.id));

  const contentDiv = document.createElement("div");
  contentDiv.className = "task-content";

  const titleSpan = document.createElement("span");
  titleSpan.className = "task-title";
  titleSpan.textContent = task.title;

  const metaDiv = document.createElement("div");
  metaDiv.className = "task-meta";

  // Priority badge
  const priorityBadge = document.createElement("span");
  priorityBadge.className = `badge badge-${task.priority}`;
  priorityBadge.textContent = `${task.priority} priority`;
  metaDiv.appendChild(priorityBadge);

  // Optional deadline badge
  if (task.deadline) {
    const deadlineInfo = formatDeadline(task.deadline, task.completed);
    const deadlineSpan = document.createElement("span");
    deadlineSpan.className = `deadline-badge${deadlineInfo.isOverdue ? " overdue" : ""}`;
    deadlineSpan.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line>
        <line x1="3" y1="10" x2="21" y2="10"></line>
      </svg>
    `;
    const dateText = document.createTextNode(deadlineInfo.label);
    deadlineSpan.appendChild(dateText);
    metaDiv.appendChild(deadlineSpan);
  }

  contentDiv.appendChild(titleSpan);
  contentDiv.appendChild(metaDiv);

  leftDiv.appendChild(checkbox);
  leftDiv.appendChild(contentDiv);

  // Right side: Edit & Delete buttons
  const actionsDiv = document.createElement("div");
  actionsDiv.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "action-btn edit-btn";
  editBtn.title = "Edit task";
  editBtn.setAttribute("aria-label", `Edit "${task.title}"`);
  editBtn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
    </svg>
  `;
  editBtn.addEventListener("click", () => openEditModal(task.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "action-btn delete-btn";
  deleteBtn.title = "Delete task";
  deleteBtn.setAttribute("aria-label", `Delete "${task.title}"`);
  deleteBtn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
  `;
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  actionsDiv.appendChild(editBtn);
  actionsDiv.appendChild(deleteBtn);

  li.appendChild(leftDiv);
  li.appendChild(actionsDiv);

  return li;
}

/**
 * Formats a YYYY-MM-DD date string and checks if an incomplete task is overdue.
 */
function formatDeadline(dateString, isCompleted) {
  const [year, month, day] = dateString.split("-").map(Number);
  const dueDate = new Date(year, month - 1, day);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const formatted = dueDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  const isOverdue = !isCompleted && dueDate < today;
  const isToday = dueDate.getTime() === today.getTime();

  let label = formatted;
  if (isOverdue) {
    label = `Overdue (${formatted})`;
  } else if (isToday) {
    label = `Due Today (${formatted})`;
  }

  return { label, isOverdue };
}
