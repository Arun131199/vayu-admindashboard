import Chart from "react-apexcharts";

interface ReusableChartProps {
    title?: string;
    type?: | "line"
    | "area"
    | "bar"
    | "pie"
    | "donut"
    | "radialBar"
    | "scatter"
    | "bubble"
    | "heatmap"
    | "candlestick"
    | "boxPlot"
    | "radar"
    | "polarArea"
    | "rangeBar"
    | "rangeArea"
    | "treemap";
    series: any[];
    categories?: string[];
    labels?: string[];
    height?: number;
    stacked?: boolean;
    /** Only the chart, for use inside another card */
    bare?: boolean;
    formatAxis?: (value: number) => string;
    formatValue?: (value: number) => string;
}

export default function ReusableChart({
    title,
    type = "line",
    series,
    categories = [],
    labels = [],
    height = 300,
    stacked = false,
    bare = false,
    formatAxis,
    formatValue,
}: ReusableChartProps) {
    const options: any = {
        chart: {
            stacked,
            // readable on both the light and the dark card
            foreColor: "#8b93a1",
            toolbar: {
                show: false,
            },
            animations: {
                enabled: false,
            },
        },

        stroke: {
            curve: "smooth",
        },

        dataLabels: {
            enabled: false,
        },

        grid: {
            borderColor: "#8b93a140",
        },

        colors: ["#f59e0b", "#6366f1", "#10b981", "#ef4444", "#0ea5e9"],

        xaxis: {
            categories: categories,
        },

        labels: labels,
    };
    if (formatAxis) options.yaxis = { labels: { formatter: formatAxis } };
    if (formatValue) options.tooltip = { y: { formatter: formatValue } };
    if (bare) return <Chart options={options} series={series} type={type} height={height} />;

    const cardMinHeight = height + 88;

    return (
        <div
            className="w-full rounded-xl bg-white p-4 shadow-lg dark:bg-gray-900"
            style={{ minHeight: `${cardMinHeight}px` }}
        >
            {title && (
                <h2 className="text-lg font-semibold mb-4 dark:text-white">
                    {title}
                </h2>
            )}

            <Chart
                options={options}
                series={series}
                type={type}
                height={height}
            />
        </div>
    );
}
