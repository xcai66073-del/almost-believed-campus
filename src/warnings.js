const stories = {
  intern: {
    title: '实习招聘',
    warning: '岗位写得详细，也可能是冒名招聘。',
    risk: '你选择提交模拟资料。真实证件可能被冒用。',
    safe: '你暂缓提交，先核实招聘方身份。',
    action: '去企业官网查岗位，确认收件人再交资料。'
  },
  ticket: {
    title: '演出票务',
    warning: '有票面截图，也可能收钱不出票。',
    risk: '你选择先付模拟票款。真实转账可能难以追回。',
    safe: '你暂停付款，先查主办方公布的渠道。',
    action: '从主办方入口购票，别凭截图私下转账。'
  }
};

export function warnings(session) {
  return Object.keys(stories)
    .sort((a,b)=>Number(session[b].risk)-Number(session[a].risk))
    .map(key=>{
      const item=stories[key], risk=session[key].risk;
      return `<article class="signal ${risk?'risk':''}">
        <div><b>${item.title}</b><span>${risk?'需要留意':'已选择先核实'}</span></div>
        <h2>${item.warning}</h2>
        <p>${risk?item.risk:item.safe}</p>
        <strong>${item.action}</strong>
      </article>`;
    }).join('');
}
