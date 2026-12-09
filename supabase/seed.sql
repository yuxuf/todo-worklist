-- =============================================================
-- 示例数据（取自原 Excel「待办工作」工作表的前 3 条记录）
-- 仅在 todos 表为空时写入，可重复执行
-- =============================================================

insert into public.todos (seq, title, content, due_date, progress, source)
select * from (
  values
    (1, '变电验收PC同步', '完成变电验收 PC 端与主站数据同步逻辑开发，处理工程代码分支合并及冲突解决', current_date, 60, '变电验收项目组'),
    (2, '输电风险评估设备照片接口', '提供输电风险评估所需设备照片的上传、存储与查询接口，完成与前端联调', current_date, 40, '输电风险评估项目组'),
    (3, '变电验收APP测试', '执行变电验收 APP 功能测试与机型兼容性验证，提交缺陷并跟踪闭环', current_date, 20, '变电验收项目组')
) as seed(seq, title, content, due_date, progress, source)
where not exists (select 1 from public.todos);
