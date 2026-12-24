import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Card,
    CardActionArea,
    CardContent,
    Typography,
    alpha,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import PageTitle from '../../components/PageTitle';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ROUTES } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { PERMISSIONS } from '../../utils/constants';

export default function Report() {
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const navigate = useNavigate();

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Reports' }]);
    }, [breadcrumbContext]);

    const reportCards = [
        {
            key: 'recovery',
            title: 'Recovery Report',
            description: 'Track monthly recovery from clients and follow up.',
            route: ROUTES.REPORTS.RECOVERY,
            show: hasPermission(PERMISSIONS.REPORT.RECOVERY),
            icon: <AssessmentOutlinedIcon />,
            color: 'primary' as const,
        },
        {
            key: 'collection',
            title: 'Collection Report',
            description: 'View total amounts collected on a monthly, quarterly, and annual basis.',
            route: ROUTES.REPORTS.COLLECTION,
            show: hasPermission(PERMISSIONS.REPORT.COLLECTION),
            icon: <AccountBalanceWalletOutlinedIcon />,
            color: 'success' as const,
        },
    ];

    return (
        <>
            <PageTitle title="Reports" />
            <Grid container spacing={2.5}>
                {reportCards.filter(report => report.show).map((report) => (
                    <Grid key={report.key} size={{ xs: 12, sm: 6, md: 4 }}>
                        <Card
                            sx={{
                                height: '100%',
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    boxShadow: 4,
                                },
                            }}
                        >
                            <CardActionArea
                                onClick={() => navigate(report.route)}
                                sx={{ height: '100%', alignItems: 'stretch' }}
                            >
                                <CardContent
                                    sx={{
                                        p: 3,
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 1.5,
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: 44,
                                            height: 44,
                                            borderRadius: 2,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            bgcolor: (theme) => alpha(theme.palette[report.color].main, 0.1),
                                            color: `${report.color}.main`,
                                        }}
                                    >
                                        {report.icon}
                                    </Box>

                                    <Box>
                                        <Typography variant="h6" fontWeight={600} gutterBottom>
                                            {report.title}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {report.description}
                                        </Typography>
                                    </Box>

                                    <Box
                                        sx={{
                                            mt: 'auto',
                                            pt: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 0.5,
                                            color: `${report.color}.main`,
                                        }}
                                    >
                                        <Typography variant="body2" fontWeight={600}>
                                            Open report
                                        </Typography>
                                        <ArrowForwardRoundedIcon fontSize="small" />
                                    </Box>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </>
    );
}