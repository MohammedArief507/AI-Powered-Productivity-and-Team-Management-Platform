// Can someone with role `myRole` remove a person with role `targetRole` from a project?
// (The server checks this rule again.)
//   owner    can remove anyone except the owner
//   manager  can remove regular members only
//   anyone   can remove themselves (leave), except the owner
export const canRemoveMember = (myRole, targetRole, isSelf = false) =>
  targetRole !== 'owner' &&
  (isSelf || myRole === 'owner' || (myRole === 'manager' && targetRole === 'member'));
