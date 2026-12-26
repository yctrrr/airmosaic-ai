// Use monthly test results. Highlight the largest RMSE in each of two model series.
const data = rows.filter(d => ["random_forest", "mlp"].includes(d.key))
const peaks = [...new Set(data.map(d => d.key))].map(key =>
  data.filter(d => d.key === key).reduce((a,b) => a.rmse > b.rmse ? a : b)
)
Plot.plot({
  title: "随机森林与多层感知机的逐月 PM2.5 预测误差",
  x: {label:"月份", ticks:12},
  y: {label:"RMSE (μg/m³)", nice:true, grid:true},
  marginTop:65, marginRight:78,
  marks:[
    Plot.line(data,{x:"month", y:"rmse", stroke:"model"}),
    Plot.dot(data,{x:"month", y:"rmse", fill:"model", r:4, title:d=>d.model+" · "+d.month+" 月 · "+d.rmse.toFixed(3)}),
    Plot.dot(peaks,{x:"month", y:"rmse", r:8, stroke:"model", fill:"none", strokeWidth:2}),
    Plot.text(peaks.slice(0,1),{x:"month", y:"rmse", text:d=>d.rmse.toFixed(2), textAnchor:"start", dx:13, dy:-23, fill:"model"}),
    Plot.text(peaks.slice(1),{x:"month", y:"rmse", text:d=>d.rmse.toFixed(2), textAnchor:"start", dx:13, dy:-4, fill:"model"})
  ]
})
