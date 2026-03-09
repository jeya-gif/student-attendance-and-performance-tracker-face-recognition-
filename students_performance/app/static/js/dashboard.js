(function () {
  if (typeof DASHBOARD_STATS === "undefined") {
    return;
  }

  const stats = DASHBOARD_STATS;

  const riskCanvas = document.getElementById("riskChart");
  const resultCanvas = document.getElementById("resultChart");

  if (riskCanvas && window.Chart) {
    const riskData = stats.risk_counts || {};
    new Chart(riskCanvas, {
      type: "bar",
      data: {
        labels: Object.keys(riskData),
        datasets: [
          {
            label: "Students",
            data: Object.values(riskData),
            backgroundColor: ["#28a745", "#ffc107", "#dc3545"],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });
  }

  if (resultCanvas && window.Chart) {
    const resultData = stats.result_counts || {};
    new Chart(resultCanvas, {
      type: "pie",
      data: {
        labels: Object.keys(resultData),
        datasets: [
          {
            data: Object.values(resultData),
            backgroundColor: ["#007bff", "#6c757d"],
          },
        ],
      },
      options: {
        responsive: true,
      },
    });
  }
})();

