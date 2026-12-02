
$(document).ready(function () {

    // ----------------------------------
    // 1. SELECT HTML ELEMENTS
    // ----------------------------------

    const form = $("#task-form");
    const taskInput = $("#task-input");
    const categoryInput = $("#task-category");
    const deadlineInput = $("#task-deadline");

    const taskList = $("#task-list");
    const itemsLeft = $("#items-left");
    const errorMessage = $("#error-message");

    const searchInput = $("#task-search");
    const filterButtons = $(".filter");

    const totalTasksElement = $("#total-tasks");
    const completedTasksElement = $("#completed-tasks");
    const remainingTasksElement = $("#remaining-tasks");

    const progressBar = $("#progress-bar");
    const progressText = $("#progress-text");
    const progressDescription = $("#progress-description");


    // ----------------------------------
    // 2. VARIABLES
    // ----------------------------------

    let tasks = [];
    let currentFilter = "all";
    let searchTerm = "";

    const storageKey = "schoolTasks";


    // ----------------------------------
    // 3. SET MINIMUM DEADLINE TO TODAY
    // ----------------------------------

    function getTodayString() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    deadlineInput.attr("min", getTodayString());


    // ----------------------------------
    // 4. LOAD TASKS FROM LOCAL STORAGE
    // ----------------------------------

    function loadTasks() {
        try {
            const savedTasks = localStorage.getItem(storageKey);

            if (savedTasks) {
                const parsedTasks = JSON.parse(savedTasks);

                if (Array.isArray(parsedTasks)) {
                    tasks = parsedTasks.filter(task =>
                        task &&
                        typeof task === "object" &&
                        typeof task.title === "string" &&
                        typeof task.completed === "boolean"
                    );
                }
            }

        } catch (error) {
            console.error("Could not load tasks:", error);
            tasks = [];
        }
    }


    // ----------------------------------
    // 5. SAVE TASKS
    // ----------------------------------

    function saveTasks() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(tasks));
            errorMessage.text("");

            return true;

        } catch (error) {
            console.error("Could not save tasks:", error);

            errorMessage.text(
                "Saving failed. Please check your browser storage."
            );

            return false;
        }
    }


    // ----------------------------------
    // 6. FORM VALIDATION
    // ----------------------------------

    function showFieldError(input, errorElement, message) {
        input.addClass("invalid");
        errorElement.text(message);
    }

    function clearFieldError(input, errorElement) {
        input.removeClass("invalid");
        errorElement.text("");
    }

    function validateForm() {

        let isValid = true;

        const title = taskInput.val().trim();
        const category = categoryInput.val().trim();
        const deadline = deadlineInput.val();

        const titleError = $("#title-error");
        const categoryError = $("#category-error");
        const deadlineError = $("#deadline-error");

        clearFieldError(taskInput, titleError);
        clearFieldError(categoryInput, categoryError);
        clearFieldError(deadlineInput, deadlineError);

        if (title.length < 3 || title.length > 150) {
            showFieldError(
                taskInput,
                titleError,
                "Task name must be between 3 and 150 characters."
            );

            isValid = false;
        }

        if (category.length < 2 || category.length > 50) {
            showFieldError(
                categoryInput,
                categoryError,
                "Category must be between 2 and 50 characters."
            );

            isValid = false;
        }

        if (!deadline) {
            showFieldError(
                deadlineInput,
                deadlineError,
                "Please select a deadline."
            );

            isValid = false;

        } else if (deadline < getTodayString()) {
            showFieldError(
                deadlineInput,
                deadlineError,
                "Deadline cannot be in the past."
            );

            isValid = false;
        }

        return isValid;
    }


    // ----------------------------------
    // 7. ADD NEW TASK
    // ----------------------------------

    form.on("submit", function (event) {

        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        const newTask = {
            id: Date.now() + Math.random(),
            title: taskInput.val().trim(),
            category: categoryInput.val().trim(),
            deadline: deadlineInput.val(),
            completed: false
        };

        tasks.push(newTask);

        if (!saveTasks()) {
            tasks.pop();
            return;
        }

        form[0].reset();

        $("#title-error").text("");
        $("#category-error").text("");
        $("#deadline-error").text("");

        $(".form-group input").removeClass("invalid");

        renderTasks();

        Swal.fire({
            title: "Task added!",
            text: "Your new task has been added successfully.",
            icon: "success",
            confirmButtonColor: "#43302E"
        });

    });


    // ----------------------------------
    // 8. CLEAR VALIDATION ERRORS
    // ----------------------------------

    taskInput.on("input", function () {
        clearFieldError(taskInput, $("#title-error"));
    });

    categoryInput.on("input", function () {
        clearFieldError(categoryInput, $("#category-error"));
    });

    deadlineInput.on("change", function () {
        clearFieldError(deadlineInput, $("#deadline-error"));
    });


    // ----------------------------------
    // 9. FORMAT DEADLINE
    // ----------------------------------

    function formatDate(dateString) {

        if (!dateString) {
            return "";
        }

        const parts = dateString.split("-");

        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }


    // ----------------------------------
    // 10. GET DEADLINE STATUS
    // ----------------------------------

    function getDeadlineStatus(task) {

        if (task.completed) {
            return {
                text: "Completed",
                className: "status-completed"
            };
        }

        const today = getTodayString();

        if (task.deadline < today) {
            return {
                text: "Overdue",
                className: "status-overdue"
            };
        }

        if (task.deadline === today) {
            return {
                text: "Due today",
                className: "status-today"
            };
        }

        return {
            text: "Upcoming",
            className: "status-upcoming"
        };
    }


    // ----------------------------------
    // 11. UPDATE STATISTICS
    // ----------------------------------

    function updateStatistics() {

        const total = tasks.length;

        const completed = tasks.filter(task =>
            task.completed
        ).length;

        const remaining = total - completed;

        let percentage = 0;

        if (total > 0) {
            percentage = Math.round((completed / total) * 100);
        }

        totalTasksElement.text(total);
        completedTasksElement.text(completed);
        remainingTasksElement.text(remaining);

        progressBar.val(percentage);
        progressText.text(percentage + "%");

        if (total === 0) {
            progressDescription.text("Let's get started!");

        } else if (percentage === 100) {
            progressDescription.text("Amazing! All tasks completed!");

        } else {
            progressDescription.text(
                `${completed} out of ${total} tasks completed.`
            );
        }
    }


    // ----------------------------------
    // 12. SEARCH TASKS
    // ----------------------------------

    searchInput.on("input", function () {

        searchTerm = $(this).val().trim().toLowerCase();

        renderTasks();

    });


    // ----------------------------------
    // 13. FILTER TASKS
    // ----------------------------------

    filterButtons.on("click", function () {

        currentFilter = $(this).data("filter");

        filterButtons.removeClass("active");
        filterButtons.attr("aria-pressed", "false");

        $(this).addClass("active");
        $(this).attr("aria-pressed", "true");

        renderTasks();

    });


    // ----------------------------------
    // 14. RENDER TASKS
    // ----------------------------------

    function renderTasks() {

        taskList.empty();

        updateStatistics();

        const filteredTasks = tasks.filter(task => {

            const matchesFilter =
                currentFilter === "all" ||
                (currentFilter === "active" && !task.completed) ||
                (currentFilter === "completed" && task.completed);

            const matchesSearch =
                task.title.toLowerCase().includes(searchTerm) ||
                (task.category || "").toLowerCase().includes(searchTerm);

            return matchesFilter && matchesSearch;

        });


        // Show message if no tasks are found

        if (filteredTasks.length === 0) {

            const message = $("<p>")
                .addClass("empty-message");

            if (tasks.length === 0) {
                message.text("No tasks yet. Add your first task!");

            } else if (searchTerm !== "") {
                message.text("No tasks match your search.");

            } else {
                message.text("No tasks in this category.");
            }

            taskList.append(message);

        }


        // Create task elements

        filteredTasks.forEach(task => {

            const listItem = $("<li>")
                .addClass("task-item");

            if (task.completed) {
                listItem.addClass("completed");
            }

            const taskInfo = $("<div>")
                .addClass("task-info");

            const taskTitle = $("<span>")
                .addClass("task-title")
                .text(task.title);

            const taskDetails = $("<div>")
                .addClass("task-details");

            const category = $("<span>")
                .text("Subject: " + (task.category || "Not specified"));

            const deadline = $("<span>")
                .text("Deadline: " + formatDate(task.deadline));

            const status = getDeadlineStatus(task);

            const statusLabel = $("<span>")
                .addClass("deadline-status")
                .addClass(status.className)
                .text(status.text);

            taskDetails.append(category, deadline);

            taskInfo.append(
                taskTitle,
                taskDetails,
                statusLabel
            );


            // Task action buttons

            const taskActions = $("<div>")
                .addClass("task-actions");

            const toggleButton = $("<button>")
                .addClass("toggle-task")
                .attr("type", "button")
                .text(task.completed ? "Undo" : "Complete");

            const deleteButton = $("<button>")
                .addClass("delete-task")
                .attr("type", "button")
                .text("Delete");

            taskActions.append(toggleButton, deleteButton);

            listItem.append(taskInfo, taskActions);

            // Store task ID on the list item
            listItem.attr("data-id", task.id);

            taskList.append(listItem);

        });


        // Update remaining task text

        const remaining = tasks.filter(task =>
            !task.completed
        ).length;

        itemsLeft.text(
            remaining === 1
                ? "1 task left"
                : remaining + " tasks left"
        );

    }


    // ----------------------------------
    // 15. COMPLETE OR UNDO TASK
    // ----------------------------------

    taskList.on("click", ".toggle-task", function () {

        const taskId = $(this).closest(".task-item").attr("data-id");

        const task = tasks.find(item =>
            String(item.id) === taskId
        );

        if (!task) {
            return;
        }

        task.completed = !task.completed;

        if (!saveTasks()) {
            task.completed = !task.completed;
            return;
        }

        renderTasks();

    });


    // ----------------------------------
    // 16. DELETE TASK
    // ----------------------------------

    taskList.on("click", ".delete-task", function () {

        const taskId = $(this).closest(".task-item").attr("data-id");

        Swal.fire({
            title: "Delete this task?",
            text: "This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#C76B78",
            cancelButtonColor: "#8A7772"
        }).then((result) => {

            if (result.isConfirmed) {

                const oldTasks = [...tasks];

                tasks = tasks.filter(task =>
                    String(task.id) !== taskId
                );

                if (!saveTasks()) {
                    tasks = oldTasks;
                    renderTasks();
                    return;
                }

                renderTasks();

                Swal.fire({
                    title: "Deleted!",
                    text: "The task has been removed.",
                    icon: "success",
                    confirmButtonColor: "#43302E"
                });

            }

        });

    });


    // ----------------------------------
    // 17. CLEAR COMPLETED TASKS
    // ----------------------------------

    $("#clear-completed").on("click", function () {

        const completedTasks = tasks.filter(task =>
            task.completed
        );

        if (completedTasks.length === 0) {

            Swal.fire({
                title: "No completed tasks",
                text: "There are no completed tasks to clear.",
                icon: "info",
                confirmButtonColor: "#43302E"
            });

            return;
        }

        Swal.fire({
            title: "Clear completed tasks?",
            text: "All completed tasks will be removed.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Clear tasks",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#C76B78",
            cancelButtonColor: "#8A7772"
        }).then((result) => {

            if (result.isConfirmed) {

                const oldTasks = [...tasks];

                tasks = tasks.filter(task =>
                    !task.completed
                );

                if (!saveTasks()) {
                    tasks = oldTasks;
                    renderTasks();
                    return;
                }

                renderTasks();

                Swal.fire({
                    title: "Done!",
                    text: "Completed tasks have been cleared.",
                    icon: "success",
                    confirmButtonColor: "#43302E"
                });

            }

        });

    });


    // ----------------------------------
    // 18. INITIALIZE APPLICATION
    // ----------------------------------

    loadTasks();
    renderTasks();

});
