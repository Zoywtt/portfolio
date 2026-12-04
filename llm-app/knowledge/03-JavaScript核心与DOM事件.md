# JavaScript 核心与 DOM 事件

## 变量与作用域

现代 JavaScript 使用 `const` 与 `let` 声明变量，不再使用 `var`。`const` 表示绑定不可重新赋值，但对象内部属性仍可修改；`let` 用于需要重新赋值的场景。

块级作用域由 `{}` 决定，`let`/`const` 在块内有效，且存在暂时性死区：声明前访问会抛出 ReferenceError。

## 数据类型与判等

基本类型包括 string、number、boolean、null、undefined、symbol、bigint；引用类型是 object（含数组、函数）。

判断相等优先使用 `===`，避免 `==` 的隐式类型转换。判断 `NaN` 用 `Number.isNaN()`。判断数组用 `Array.isArray()`，判断普通对象可用 `Object.prototype.toString.call(x) === "[object Object]"`。

`typeof null` 返回 `"object"` 是历史遗留问题，因此判断 null 要直接 `x === null`。

## 闭包与防抖节流

闭包是函数与其词法作用域的组合，常用于封装私有状态。典型应用是防抖：

```javascript
function zyf_debounce(zyf_fn, zyf_delay) {
    let zyf_timer = null;
    return function () {
        const zyf_args = arguments;
        const zyf_ctx = this;
        clearTimeout(zyf_timer);
        zyf_timer = setTimeout(function () {
            zyf_fn.apply(zyf_ctx, zyf_args);
        }, zyf_delay);
    };
}
```

防抖适合搜索框输入、窗口 resize 结束后的处理；节流适合滚动监听、拖拽等持续触发场景，保证固定时间间隔最多执行一次。

## DOM 查询与操作

查询用 `document.getElementById`、`document.querySelector`、`document.querySelectorAll`。`querySelectorAll` 返回的是静态 NodeList，不会随 DOM 变化自动更新；`getElementsByClassName` 返回的是动态 HTMLCollection。

创建元素推荐 `document.createElement` 配合 `textContent` 赋值，避免用 `innerHTML` 拼接用户输入，否则会有 XSS 风险。需要批量插入时先用 `DocumentFragment` 收集，再一次性挂载，减少重排次数。

## 事件机制

事件流分捕获、目标、冒泡三阶段。`addEventListener(type, handler, options)` 的第三个参数传 `true` 表示在捕获阶段处理，传 `{ once: true }` 表示只触发一次，传 `{ passive: true }` 可提升滚动性能。

事件委托利用冒泡，把监听器挂在父元素上，通过 `event.target.closest()` 判断来源，适合列表、动态生成的卡片。

`preventDefault()` 阻止默认行为（如链接跳转、表单提交），`stopPropagation()` 阻止继续传播，二者作用不同，不要混用。

## 异步与 fetch

`fetch` 返回 Promise，只有网络失败才 reject，HTTP 404/500 仍会 resolve，因此必须手动检查 `response.ok`。

```javascript
async function zyf_request(zyf_url, zyf_options) {
    const zyf_resp = await fetch(zyf_url, zyf_options);
    const zyf_text = await zyf_resp.text();
    if (!zyf_resp.ok) {
        throw new Error("HTTP " + zyf_resp.status + " " + zyf_text);
    }
    return JSON.parse(zyf_text);
}
```

并发请求用 `Promise.all`，但要意识到任一失败会导致整体失败；需要部分成功时用 `Promise.allSettled`。

中断请求使用 `AbortController`：把 `controller.signal` 传给 fetch，调用 `controller.abort()` 即可取消，捕获到的错误名为 `AbortError`，应单独提示“已停止生成”而不是报错。
