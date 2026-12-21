import { useEffect, useState, useContext } from 'react';
import {
    Card, CardContent, Box, Stack, CircularProgress,
    Table, TableBody, TableCell, TableContainer,
    TableFooter, TableHead, TablePagination, TableRow,
    IconButton, FormControl, InputLabel, Select, MenuItem, Chip, Checkbox, Button,
    useTheme, useMediaQuery
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import DeleteIcon from '@mui/icons-material/Delete';
import { NavLink, useSearchParams } from 'react-router-dom';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import { AdminContext } from '../../hooks/AdminContext';
import { ROUTES, constants, PERMISSIONS, PLOT_STATUS, PLOT_STATUS_COLOR } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { GetPlots, DeletePlots } from '../../services/plot.service';
import { GetBlocks } from '../../services/block.service';
import { GetCategories } from '../../services/category.service';
import AppDialog from '../../components/AppDialog';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import ListingCard from '../../components/ListingCard';
import { SelectClearIcon } from '../../components/SelectClearIcon';

const clearableSelectControlSx = {
    '&:hover .clear-select-btn': {
        opacity: 1,
    },
};

function Plot() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const [searchParams, setSearchParams] = useSearchParams();
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const toastContext: any = useContext(ToastContext);
    const adminContext: any = useContext(AdminContext);
    const currencyCode = adminContext.projects?.find(
        (project: any) => project.uuid === adminContext.projectUuid
    )?.currencyCode || '';
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({ page: 1, perPage: constants.PER_PAGE, total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState<any[]>([]);
    const [blocks, setBlocks] = useState<{ uuid: string; name: string }[]>([]);
    const [categories, setCategories] = useState<{ uuid?: string; id?: string; name: string }[]>([]);
    const [blockId, setBlockId] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const statusParam = (searchParams.get('status') || '').toUpperCase();
    const validStatusParam = Object.values(PLOT_STATUS).includes(statusParam as PLOT_STATUS)
        ? statusParam
        : '';
    const [status, setStatus] = useState(validStatusParam);
    const [selected, setSelected] = useState<string[]>([]);
    const [deleteIds, setDeleteIds] = useState<string[]>([]);
    const [deleting, setDeleting] = useState(false);
    const canDelete = hasPermission(PERMISSIONS.PLOT.DELETE);

    const btn = {
        to: ROUTES.PLOT.CREATE,
        label: 'Add Plot',
        show: hasPermission(PERMISSIONS.PLOT.CREATE),
    };

    const columns = [
        ...(canDelete ? [{ id: 'select', label: '', minWidth: 48 }] : []),
        { id: 'plot',     label: 'Plot',     minWidth: 120 },
        { id: 'category', label: 'Category', minWidth: 160 },
        { id: 'area',     label: 'Area',     minWidth: 100 },
        { id: 'firstHalfPerc',     label: 'First Half',     minWidth: 100 },
        { id: 'price',    label: 'Price',    minWidth: 140 },
        { id: 'status',   label: 'Status',   minWidth: 120 },
        { id: 'actions',  label: 'Actions',  minWidth: 100 },
    ];

    const handleChangePage = (_event: unknown, newPage: number) => setPage(newPage);

    const handleBlockChange = (value: string) => { setBlockId(value); setPage(0); };
    const handleCategoryChange = (value: string) => { setCategoryId(value); setPage(0); };
    const handleStatusChange = (value: string) => {
        setStatus(value);
        setPage(0);
        setSearchParams((params) => {
            if (value) {
                params.set('status', value.toLowerCase());
            } else {
                params.delete('status');
            }
            return params;
        });
    };

    const handleDelete = () => {
        setDeleting(true);
        DeletePlots(deleteIds, adminContext.projectUuid).then((res) => {
            setDeleting(false);
            if (res.status) {
                const count = deleteIds.length;
                setDeleteIds([]);
                toastContext.setToastSeverity('success');
                toastContext.setToastMessage(`${count} plot${count === 1 ? '' : 's'} deleted.`);
                toastContext.setToast(true);
                fetchRows();
            } else {
                toastContext.setToastSeverity('error');
                toastContext.setToastMessage(res.message || 'Unable to delete plots.');
                toastContext.setToast(true);
            }
        }).catch(() => setDeleting(false));
    };

    const deletableIds = rows.filter((r) => r.deletable).map((r) => r.id);
    const allSelected = !!deletableIds.length && deletableIds.every((id) => selected.includes(id));
    const toggleSelected = (id: string) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
    const toggleAll = () => setSelected(allSelected ? [] : deletableIds);

    const renderRow = (row: any) => ({
        ...row,
        select: (
            <Checkbox
                size="small"
                disabled={!row.deletable}
                checked={selected.includes(row.id)}
                onChange={() => toggleSelected(row.id)}
            />
        ),
    });

    const fetchRows = () => {
        if (!loading) setLoading(true);
        setSelected([]);
        const params: any = { projectUuid: adminContext.projectUuid };
        if (blockId) params.blockUuid = blockId;
        if (categoryId) params.categoryUuid = categoryId;
        if (status) params.status = status;
        GetPlots({ page: page + 1 }, params).then((response: any) => {
            const list = response.list || [];
            setRows(list.map((e: any) => ({
                id: e.uuid,
                deletable: e.status === PLOT_STATUS.ACTIVE,
                plot: `${e.block?.name || ''}-${e.plotNo}`,
                category: e.category?.name || '—',
                area: e.area ?? '—',
                firstHalfPerc: e.firstHalfPerc ? e.firstHalfPerc+'%' : '—',
                price: Number.isFinite(Number(e.price))
                    ? `${currencyCode ? `${currencyCode} ` : ''}${Number(e.price).toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                    })}`
                    : '—',
                status: (
                    <Chip
                        label={e.status}
                        color={PLOT_STATUS_COLOR[e.status as PLOT_STATUS] || 'default'}
                        size="small"
                    />
                ),
                actions: (
                    <Box sx={{ display: 'flex' }}>
                        {hasPermission(PERMISSIONS.PLOT.UPDATE) && e.status === PLOT_STATUS.ACTIVE && (
                            <IconButton component={NavLink} to={ROUTES.PLOT.EDIT(e.uuid)} color="warning" size="small">
                                <ModeEditIcon fontSize="small" />
                            </IconButton>
                        )}
                        {canDelete && e.status === PLOT_STATUS.ACTIVE && (
                            <IconButton
                                color="error"
                                size="small"
                                onClick={() => setDeleteIds([e.uuid])}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        )}
                    </Box>
                ),
            })));
            setPaging(response.pagination || { page: 1, perPage: constants.PER_PAGE, total: 0, totalPages: 0 });
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Plots' }]);
        GetBlocks({ projectUuid: adminContext.projectUuid }).then(setBlocks);
        GetCategories({ projectUuid: adminContext.projectUuid }).then(setCategories);
    }, []);

    useEffect(() => {
        setStatus(validStatusParam);
        setPage(0);
    }, [searchParams]);

    useEffect(() => { fetchRows(); }, [page, blockId, categoryId, status, adminContext.projectUuid]);

    return (
        <>
            <PageTitle title="Plots" btn={btn} />
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <FormControl variant="standard" fullWidth sx={clearableSelectControlSx}>
                                <InputLabel>Block</InputLabel>
                                <Select
                                    value={blockId}
                                    onChange={(e) => handleBlockChange(e.target.value)}
                                    label="Block"
                                    sx={{ pr: blockId ? 3 : 0 }}
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(blockId)}
                                            ariaLabel="Clear block filter"
                                            onClear={() => handleBlockChange('')}
                                        />
                                    }
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {blocks.map((b) => (
                                        <MenuItem key={b.uuid} value={b.uuid}>{b.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <FormControl variant="standard" fullWidth sx={clearableSelectControlSx}>
                                <InputLabel>Category</InputLabel>
                                <Select
                                    value={categoryId}
                                    onChange={(e) => handleCategoryChange(e.target.value)}
                                    label="Category"
                                    sx={{ pr: categoryId ? 3 : 0 }}
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(categoryId)}
                                            ariaLabel="Clear category filter"
                                            onClear={() => handleCategoryChange('')}
                                        />
                                    }
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {categories.map((c) => {
                                        const key = c.uuid ?? c.id ?? c.name;
                                        return (
                                            <MenuItem key={key} value={key}>{c.name}</MenuItem>
                                        );
                                    })}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <FormControl variant="standard" fullWidth sx={clearableSelectControlSx}>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={status}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    label="Status"
                                    sx={{ pr: status ? 3 : 0 }}
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(status)}
                                            ariaLabel="Clear status filter"
                                            onClear={() => handleStatusChange('')}
                                        />
                                    }
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {Object.values(PLOT_STATUS).map((s) => (
                                        <MenuItem key={s} value={s}>
                                            <Chip label={s} color={PLOT_STATUS_COLOR[s]} size="small" />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <Box>
                        {canDelete && selected.length > 0 && (
                            <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Button
                                    variant="contained"
                                    color="error"
                                    size="small"
                                    startIcon={<DeleteIcon />}
                                    onClick={() => setDeleteIds(selected)}
                                >
                                    Delete selected ({selected.length})
                                </Button>
                            </Box>
                        )}
                        {isMobile ? (
                            <>
                                <Stack spacing={2} sx={{ opacity: loading && rows.length ? 0.5 : 1 }}>
                                    {rows.map((row) => (
                                        <ListingCard key={row.id} row={renderRow(row)} columns={columns} />
                                    ))}
                                </Stack>
                                {loading && !rows.length ? (
                                    <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                                        <CircularProgress />
                                    </Box>
                                ) : null}
                                {!loading && !rows.length ? (
                                    <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                                        No plots found
                                    </Box>
                                ) : null}
                            </>
                        ) : (
                            <TableContainer sx={{ overflowX: 'auto' }}>
                                <Table stickyHeader aria-label="plots table" sx={{ minWidth: 450 }}>
                                    <TableHead>
                                        <TableRow>
                                            {columns.map((col) => (
                                                <TableCell key={col.id} style={{ minWidth: col.minWidth }}>
                                                    {col.id === 'select' ? (
                                                        <Checkbox
                                                            size="small"
                                                            checked={allSelected}
                                                            indeterminate={!allSelected && selected.length > 0}
                                                            disabled={!deletableIds.length}
                                                            onChange={toggleAll}
                                                        />
                                                    ) : col.label}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {rows.map((row) => {
                                            const cells = renderRow(row);
                                            return (
                                                <TableRow hover key={row.id} sx={{ opacity: loading ? 0.2 : 1 }}>
                                                    {columns.map((col) => (
                                                        <TableCell key={col.id}>{cells[col.id]}</TableCell>
                                                    ))}
                                                </TableRow>
                                            );
                                        })}
                                        <TableSpinner loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                        <NoRowsFound loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                    </TableBody>
                                    <TableFooter>
                                        {loading ? (
                                            <TableSpinner loading colSpan={columns.length} rowCount={rows.length} />
                                        ) : null}
                                    </TableFooter>
                                </Table>
                            </TableContainer>
                        )}
                        <TablePagination
                            component="div"
                            count={paging.total}
                            rowsPerPage={constants.PER_PAGE}
                            page={page}
                            onPageChange={handleChangePage}
                            rowsPerPageOptions={[]}
                        />
                    </Box>
                </CardContent>
            </Card>
            <AppDialog
                open={!!deleteIds.length}
                handleDialogClose={() => setDeleteIds([])}
                title="Delete Plots"
                body={`Are you sure you want to delete ${deleteIds.length} plot${deleteIds.length === 1 ? '' : 's'}? This cannot be undone.`}
                dialogBtnLoading={deleting}
                dialogBtnLabel="Delete"
                onSubmit={handleDelete}
            />
        </>
    );
}

export default Plot;